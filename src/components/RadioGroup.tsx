export interface RadioOption { id: string; value: string; label: string; disabled?: boolean }

interface Props {
  name: string;
  options: RadioOption[];
  checked: string | null | undefined;
  onChange: (value: string) => void;
}

/** A list of .radio-row radios; render it inside a <fieldset> or an options container. */
export default function RadioGroup({ name, options, checked, onChange }: Props) {
  return (
    <>
      {options.map(o => (
        <div className={"radio-row" + (o.disabled ? " disabled" : "")} key={o.id}>
          <input type="radio" id={o.id} name={name} value={o.value}
                 checked={o.value === checked} disabled={o.disabled} onChange={() => onChange(o.value)} />
          <label htmlFor={o.id}>{o.label}</label>
        </div>
      ))}
    </>
  );
}
