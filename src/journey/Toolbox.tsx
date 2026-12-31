import { useState } from 'react';
import { Brand } from './brands';
import { toolbox } from './story';

/** The tools as icons. Pointing at one, tabbing to it or tapping it shows its name. */
export default function Toolbox() {
  const [name, setName] = useState('');
  return (
    <div className="jr-toolbox" onPointerLeave={() => setName('')}>
      {toolbox.map((group) => (
        <div key={group.title}>
          <h3>{group.title}<span aria-hidden="true">{group.items.includes(name) && name}</span></h3>
          <ul>
            {group.items.map((item) => (
              <li key={item}>
                <button type="button" aria-label={item} onPointerEnter={() => setName(item)} onFocus={() => setName(item)} onClick={() => setName(item)}>
                  <Brand name={item} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
