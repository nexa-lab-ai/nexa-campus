import ApplyForm from '../components/ApplyForm';
import ProgramInfo from '../components/ProgramInfo';
import { PROGRAM } from '../content/program';

export default function ApplyPage() {
  const initial = location.hash.includes('stajyer') ? 'stajyer' : 'fellow';
  return (
    <section className="apply wrap">
      <header className="apply-head">
        <span className="kicker">Başvuru · {PROGRAM.title}</span>
        <h1>
          Kampüste bir masa
          <br />
          <span className="grad">seni bekliyor.</span>
        </h1>
        <p className="lead">{PROGRAM.about}</p>
      </header>
      <ProgramInfo full />
      <ApplyForm initial={initial} showInfo={false} />
    </section>
  );
}
