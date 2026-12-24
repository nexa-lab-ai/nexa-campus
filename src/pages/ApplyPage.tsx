import ApplyForm from '../components/ApplyForm';
import Kesim from '../components/Kesim';
import ProgramInfo from '../components/ProgramInfo';
import { PROGRAM } from '../content/program';

export default function ApplyPage() {
  const initial = location.hash.includes('stajyer') ? 'stajyer' : 'fellow';
  return (
    <section className="apply wrap">
      <header className="apply-head with-photo">
        <Kesim as="h1" max={104} lines={['Bu masa', 'boş duruyor']} />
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
