'use client';

import { useCallback, useEffect, useState } from 'react';

/** Keeps the screen on while building: hands are busy with bricks. */
export function useScreenOn() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    const ask = async () => {
      if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
      lock = await navigator.wakeLock.request('screen').catch(() => null);
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      document.removeEventListener('visibilitychange', ask);
      void lock?.release();
    };
  }, []);
}

/** Reads the steps aloud in French. */
export function useVoice(text: string) {
  const [on, setOn] = useState(false);
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only known in the browser
    setAvailable('speechSynthesis' in window);
    return () => window.speechSynthesis?.cancel();
  }, []);

  const say = useCallback((words: string) => {
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(words);
    speech.lang = 'fr-FR';
    speech.rate = 0.95;
    window.speechSynthesis.speak(speech);
  }, []);

  useEffect(() => {
    if (on) say(text);
  }, [on, text, say]);

  return {
    available,
    on,
    toggle: () => {
      if (on) window.speechSynthesis.cancel();
      setOn(!on);
    },
    repeat: () => say(text),
  };
}
