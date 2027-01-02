import type { PublicPage } from '../api';
import { heldTime, searchOf, type WizardState } from '../wizard';
import { SlotPicker } from './slot-picker';

export function DateTimeStep({ page, state, onChange }: { page: PublicPage; state: WizardState; onChange: (patch: Partial<WizardState>) => void }) {
  const search = searchOf(state);
  if (!search || !state.service) return null;
  const zone = page.locations.find((l) => l.id === state.locationId)?.timeZone ?? page.timeZone;
  return (
    <div>
      <h2 className="text-lg font-semibold">Choose a date and time</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        {state.service.name} · {state.minutes} min{state.provider && state.provider !== 'any' ? ` with ${state.provider.name}` : ''}
      </p>
      <SlotPicker source={{ slug: page.slug, search }} value={state} onChange={onChange} businessZone={zone} ownTime={heldTime(state)?.startAt} />
    </div>
  );
}
