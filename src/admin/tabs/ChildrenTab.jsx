import { TabHeader } from '../ui.jsx';
import { BlocksEditor } from './AreasTab.jsx';

export default function ChildrenTab() {
  return (
    <>
      <TabHeader title="Crianças">Atrações da seção “Um espaço para toda a família”.</TabHeader>
      <BlocksEditor section="childrenInfo" withText noun="bloco" />
    </>
  );
}
