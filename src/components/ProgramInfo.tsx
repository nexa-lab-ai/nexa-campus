import { useState } from 'react';
import { PROGRAM, dateTR, isOpen } from '../content/program';

/** Intake period and the shared program text; track details live in TrackInfo. `full` shows everything expanded. */
export default function ProgramInfo({ full = false }: { full?: boolean }) {
  const [open, setOpen] = useState(full);
  const live = isOpen();
  return (
    <section className="program-info" aria-label="Program hakkında">
      <div className={'deadline' + (live ? '' : ' closed')}>
        {live ? (
          <>
            <b>Son başvuru: {dateTR(PROGRAM.deadline)}</b>
            <span>
              {PROGRAM.intake} Sonuçlar {dateTR(PROGRAM.results)} tarihinde e-postayla bildirilecek.
            </span>
          </>
        ) : (
          <>
            <b>Bu dönemin başvuruları kapandı.</b>
            <span>{PROGRAM.intake} Formu yine de doldurabilirsin; başvurun bir sonraki döneme alınır.</span>
          </>
        )}
      </div>
      <p className="program-lead">{PROGRAM.lab[0]}</p>
      <p className="program-lead">{PROGRAM.lab[1]}</p>
      {!full && (
        <button type="button" className="linklike" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          {open ? 'Program detaylarını gizle' : 'Programın tamamını oku →'}
        </button>
      )}
      {open && (
        <div className="program-more">
          <h3>NEXA hakkında</h3>
          <p>{PROGRAM.about}</p>
          <h3>Nasıl çalışıyoruz?</h3>
          <ul>
            {PROGRAM.how.map(x => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <h3>Örnek haftalık çalışma planı</h3>
          <ol className="week">
            {PROGRAM.week.map(w => (
              <li key={w.day}>
                <span className="mono">{w.day}</span>
                <b>{w.title}</b>
                <span>{w.text}</span>
              </li>
            ))}
          </ol>
          <div className="cols">
            <div>
              <h3>Nasıl başarılı olursun?</h3>
              <ul>
                {PROGRAM.success.map(x => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3>Aradığımız nitelikler</h3>
              <ul>
                {PROGRAM.requirements.map(x => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </div>
          </div>
          <h3>Neden NEXA Lab?</h3>
          <ul>
            {PROGRAM.why.map(x => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
