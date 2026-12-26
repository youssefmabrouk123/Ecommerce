"""Convert a small TFLite model into the compact format read by src/engine/nn.ts.

Usage: python outils/convert_model.py model.tflite public/modeles/name.bin

The two models shipped in public/modeles come from Google MediaPipe (Apache-2.0):
  personne.bin  <- @mediapipe/selfie_segmentation  selfie_segmentation.tflite
  visage.bin    <- @mediapipe/face_detection       face_detection_short_range.tflite

File layout: uint32 header length, JSON header (padded to 4 bytes), float16 weights.
Requires: pip install tflite numpy
"""
import json
import struct
import sys

import numpy as np
import tflite
from tflite.BuiltinOperator import BuiltinOperator

NAMES = {v: k for k, v in vars(BuiltinOperator).items() if not k.startswith("_")}
FLOAT32, FLOAT16, INT32 = 0, 1, 2


def options(op, cls):
    table = op.BuiltinOptions()
    opts = cls()
    opts.Init(table.Bytes, table.Pos)
    return opts


def convert(source: str, target: str) -> None:
    raw = open(source, "rb").read()
    model = tflite.Model.GetRootAsModel(raw, 0)
    graph = model.Subgraphs(0)
    weights, offset, constants, alias, ops = [], 0, {}, {}, []

    def shape(i):
        t = graph.Tensors(i)
        return [int(x) for x in t.ShapeAsNumpy()] if t.ShapeLength() else []

    def constant(i):
        t = graph.Tensors(i)
        buf = model.Buffers(t.Buffer())
        if buf.DataLength() == 0:
            return None
        kind = {FLOAT32: np.float32, FLOAT16: np.float16, INT32: np.int32}[t.Type()]
        return np.frombuffer(buf.DataAsNumpy().tobytes(), dtype=kind).reshape(shape(i))

    def use(i):
        """Return the tensor id, storing its weights the first time it is met."""
        nonlocal offset
        i = alias.get(int(i), int(i))
        if i in constants:
            return i
        data = constant(i)
        if data is not None and data.dtype != np.int32:
            flat = data.astype(np.float16).ravel()
            constants[i] = {"shape": shape(i), "at": offset, "size": int(flat.size)}
            weights.append(flat)
            offset += int(flat.size)
        return i

    for k in range(graph.OperatorsLength()):
        op = graph.Operators(k)
        code = model.OperatorCodes(op.OpcodeIndex())
        name = NAMES[max(code.BuiltinCode(), code.DeprecatedBuiltinCode())]
        inputs = [int(i) for i in op.InputsAsNumpy()]
        out = int(op.OutputsAsNumpy()[0])
        if name == "DEQUANTIZE":  # float16 weights, used directly
            alias[out] = inputs[0]
            continue
        node = {"op": name, "out": out, "shape": shape(out)}
        if name in ("CONV_2D", "DEPTHWISE_CONV_2D"):
            o = options(op, tflite.Conv2DOptions if name == "CONV_2D" else tflite.DepthwiseConv2DOptions)
            assert o.FusedActivationFunction() == 0 and o.DilationHFactor() == 1
            node.update(stride=o.StrideH(), same=o.Padding() == 0)
        elif name in ("MAX_POOL_2D", "AVERAGE_POOL_2D"):
            o = options(op, tflite.Pool2DOptions)
            node.update(stride=o.StrideH(), size=[o.FilterHeight(), o.FilterWidth()], same=o.Padding() == 0)
        elif name == "RESIZE_BILINEAR":
            o = options(op, tflite.ResizeBilinearOptions)
            node.update(align=bool(o.AlignCorners()), half=bool(o.HalfPixelCenters()))
            inputs = inputs[:1]
        elif name == "PAD":  # only channel padding is used by these models
            pads = constant(inputs[1]).tolist()
            assert all(p == [0, 0] for p in pads[:3]) and pads[3][0] == 0
            inputs = inputs[:1]
        elif name == "RESHAPE":
            inputs = inputs[:1]
        elif name == "CUSTOM":  # MediaPipe's transposed convolution, 2x2 kernel with stride 2
            assert code.CustomCode().decode() == "Convolution2DTransposeBias" and shape(inputs[1])[1:3] == [2, 2]
            node["op"] = "UPCONV_2X2"
        node["in"] = [use(i) for i in inputs]
        ops.append(node)

    header = json.dumps({
        "input": {"id": int(graph.InputsAsNumpy()[0]), "shape": shape(graph.InputsAsNumpy()[0])},
        "outputs": [int(i) for i in graph.OutputsAsNumpy()],
        "weights": constants,
        "ops": ops,
    }, separators=(",", ":")).encode()
    header += b" " * (-(4 + len(header)) % 4)
    with open(target, "wb") as f:
        f.write(struct.pack("<I", len(header)) + header + np.concatenate(weights).tobytes())
    print(target, "ops", len(ops), "weights", offset, "header", len(header))


if __name__ == "__main__":
    convert(sys.argv[1], sys.argv[2])
