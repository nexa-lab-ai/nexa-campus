import ApplyForm from '../components/ApplyForm';
import Kesim from '../components/Kesim';
import ProgramInfo from '../components/ProgramInfo';
import { PROGRAM } from '../content/program';

export default function ApplyPage() {
  const initial = location.hash.includes('stajyer') ? 'stajyer' : 'fellow';
  return (
    <section className="apply wrap">
      <header className="apply-head">
        <Kesim as="h1" max={104} lines={['Kampüste', 'bir masa ayır']} />
        <p className="lead">{PROGRAM.title}: üç aylık Fellowship ya da staj. İkisi de uzaktan ve haftalık teslimle ilerler.</p>
      </header>
      <ProgramInfo full />
      <ApplyForm initial={initial} showInfo={false} />
    </section>
  );
}
