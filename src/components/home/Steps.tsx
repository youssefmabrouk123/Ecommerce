'use client';

/* eslint-disable @next/next/no-img-element -- sized by hand */
import { useKit } from '@/lib/kit-store';
import s from './Steps.module.css';

const EXAMPLES = ['fidele', 'margoum'] as const;

export function Steps() {
  const [kit] = useKit();
  return (
    <section className="band">
      <div className="wrap">
        <h2 className={s.title}>De la boîte au mur</h2>
        <ol className={s.steps}>
          <li className={s.wide}>
            <div className={s.visual}>
              <img
                src={`/images/contenu-${kit.id}.webp`}
                width={1440}
                height={1080}
                alt="Le contenu du kit : la plaque et son cadre, cinq tas de briques numérotés, la carte avec le code et l’outil pour décoller"
                loading="lazy"
              />
            </div>
            <h3>
              <span className="num">1</span>Ouvrez la boîte
            </h3>
            <p>Une plaque, un cadre, 3 500 briques en cinq sachets numérotés, et une carte.</p>
          </li>
          <li>
            <div className={`${s.visual} ${s.card}`}>
              <div className={s.ticket}>
                <span>Votre code</span>
                <b className="num">K7QF-9M2B</b>
              </div>
            </div>
            <h3>
              <span className="num">2</span>Entrez le code
            </h3>
            <p>Il est imprimé sur la carte. Il ouvre l’atelier en ligne, sans compte à créer.</p>
          </li>
          <li>
            <div className={`${s.visual} ${s.trio}`}>
              <img src="/images/exemples/ines.jpg" alt="Portrait d’une jeune femme" width={720} height={720} loading="lazy" />
              {EXAMPLES.map((theme) => (
                <span className="bricks" key={theme}>
                  <img src={`/mosaiques/${kit.id}/ines-${theme}.png`} alt={`Le même portrait en briques, thème ${theme}`} loading="lazy" />
                </span>
              ))}
            </div>
            <h3>
              <span className="num">3</span>Choisissez la photo et le thème
            </h3>
            <p>L’aperçu est immédiat. Changez de thème, recadrez, ajustez la lumière jusqu’à ce que le portrait vous plaise.</p>
          </li>
          <li className={s.wide}>
            <div className={s.visual}>
              <img
                src={`/images/macro-${kit.id}.webp`}
                width={1440}
                height={1080}
                alt="Gros plan sur les briques posées, à côté de la partie encore vide de la plaque"
                loading="lazy"
              />
            </div>
            <h3>
              <span className="num">4</span>Montez, puis accrochez
            </h3>
            <p>L’atelier vous guide jusqu’à la dernière brique. Le cadre a son crochet : il ne reste qu’à trouver le mur.</p>
          </li>
        </ol>
      </div>
    </section>
  );
}
