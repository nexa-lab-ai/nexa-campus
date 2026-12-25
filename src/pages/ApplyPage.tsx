import ApplyForm from '../components/ApplyForm';
import ProgramInfo from '../components/ProgramInfo';
import { PROGRAM } from '../content/program';

export default function ApplyPage() {
  const initial = location.hash.includes('stajyer') ? 'stajyer' : 'fellow';
  return (
    <section className="apply wrap">
      <header className="apply-head with-photo">
        <h1 className="title">Ekibe başvur</h1>
        <p className="lead">
          {PROGRAM.title}: üç aylık Fellowship ya da staj. İkisi de uzaktan ve haftalık teslimle ilerler.
        </p>
        <img
          src={import.meta.env.BASE_URL + 'maket/basvur.webp'}
          alt="Maketteki boş masa ve yanında kesikli çizgiyle çizilmiş bir kişi"
          width={1200}
          height={900}
        />
      </header>
      <ProgramInfo />
      <ApplyForm initial={initial} showInfo={false} />
    </section>
  );
}
