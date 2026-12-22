// =====================================================================
// 5-OSÉ CENTRUM KOVOSVIT MAS MCV 1000 SPRINT 5AX – krížový stôl s kolískou, iTNC 530; simulácia je v cnc/CncCore.jsx
// =====================================================================
import { useState } from 'react';
import { CncCore } from './cnc/CncCore';
import { LONG_BALL, progImpeller } from './cnc/impeller';
import { defaultTools } from './cnc/tooling';
import { MCV } from './precision/profiles';
import { createMcvModel } from './precision/mcvModel';

export default function McvSimulator({ onBack, params }) {
  const [text, setText] = useState(progImpeller);
  const [tools, setTools] = useState(() => [...defaultTools(), LONG_BALL()]);
  const [progId, setProgId] = useState('wheel');
  return (
    <CncCore
      model={MCV.id}
      setModel={() => {}}
      createModel={createMcvModel}
      {...{ onBack, params, text, setText, tools, setTools, progId, setProgId }}
    />
  );
}
