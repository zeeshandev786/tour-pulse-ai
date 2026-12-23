import { useEffect, useRef, useState } from 'react';
import { autocomplete } from '../../api/geo.js';
import type { AutocompleteSuggestion } from '../../api/types.js';
import { Input } from '../ui/input.js';

export type AddressSelection = { placeId: string; sessionToken: string; displayText: string };

export function AddressAutocomplete({
  initialDisplayText,
  text,
  onSelect,
  placeholder = 'Start typing an address',
}: {
  initialDisplayText?: string;
  /** Overrides the input text from outside (e.g. address picked on the map). */
  text?: string;
  onSelect: (value: AddressSelection) => void;
  placeholder?: string;
}) {
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState(initialDisplayText ?? '');
  const [suggestions, setSuggestions] = useState<AutocompleteSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (text !== undefined) setInputValue(text);
  }, [text]);

  useEffect(() => () => window.clearTimeout(debounceRef.current), []);

  function handleInput(value: string) {
    setInputValue(value);
    window.clearTimeout(debounceRef.current);
    if (value.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    debounceRef.current = window.setTimeout(async () => {
      const token = sessionToken ?? crypto.randomUUID();
      setSessionToken(token);
      const res = await autocomplete(value, token);
      setSuggestions(res.suggestions);
      setOpen(true);
    }, 250);
  }

  function handleSelect(s: AutocompleteSuggestion) {
    setInputValue(s.fullText);
    setOpen(false);
    setSuggestions([]);
    onSelect({ placeId: s.placeId, sessionToken: sessionToken!, displayText: s.fullText });
    setSessionToken(null); // next search starts a new autocomplete session
  }

  return (
    <div className="relative">
      <Input
        value={inputValue}
        onFocus={() => setSessionToken((token) => token ?? crypto.randomUUID())}
        onChange={(e) => handleInput(e.target.value)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {open && suggestions.length > 0 && (
        <ul className="absolute z-20 mt-1 w-full rounded-[var(--radius-field)] border border-slate-200 bg-white shadow-lg">
          {suggestions.map((s) => (
            <li key={s.placeId}>
              <button
                type="button"
                className="block w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(s)}
              >
                <div className="font-medium text-text">{s.mainText}</div>
                <div className="text-text-secondary">{s.secondaryText}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
