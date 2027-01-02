import { AnimatePresence, motion } from 'motion/react';
import { Globe, MapPin, Phone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/misc';
import { formatMoney } from '@/lib/format';
import type { PublicPage } from '../api';
import { fmtDate, fmtTime, zoneLabel } from '../time';
import { endOf, heldTime, priceOf, type WizardState } from '../wizard';

export function SummaryCard({ page, state }: { page: PublicPage; state: WizardState }) {
  const { service, provider, startAt } = state;
  const end = endOf(state);
  const price = priceOf(state);
  const held = heldTime(state);
  const place = page.locations.find((l) => l.id === state.locationId);
  const rows: [string, string][] = [];
  if (service) {
    rows.push(['Service', service.name], ['Length', `${state.minutes} min`]);
    if (place) rows.push(['Location', place.name]);
    else if (service.mode !== 'in_person') rows.push(['Where', service.mode === 'online' ? 'Online' : 'Phone call']);
    if (held) rows.push(['Provider', held.provider.name]);
    else if (provider) rows.push(['Provider', provider === 'any' ? 'Anyone available' : provider.name]);
    if (startAt && end) rows.push(['Date', fmtDate(startAt, state.tz, { weekday: 'short', month: 'short', day: 'numeric' })], ['Time', `${fmtTime(startAt, state)} – ${fmtTime(end, state)}`]);
  }

  return (
    <Card className="lg:sticky lg:top-20">
      <CardHeader className="pb-4">
        <CardTitle>Booking summary</CardTitle>
      </CardHeader>
      <CardContent>
        {!price ? (
          <p className="text-sm text-muted-foreground">Choose a service to get started.</p>
        ) : (
          <>
            <div className="divide-y text-sm">
              <AnimatePresence initial={false}>
                {rows.map(([label, value]) => (
                  <motion.div key={label} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                    <div className="flex justify-between gap-4 py-2">
                      <span className="text-muted-foreground">{label}</span>
                      <motion.span key={value} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-w-0 break-words text-right font-medium">
                        {value}
                      </motion.span>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
            <Separator className="my-3" />
            <div className="flex items-end justify-between">
              <span className="text-sm text-muted-foreground">Price</span>
              <span className="text-2xl font-bold tracking-tight">{formatMoney(price, 'Free')}</span>
            </div>
            <div className="mt-2 space-y-1 text-xs text-muted-foreground">
              {price.amount > 0 && <p>Nothing to pay now. You pay the business directly.</p>}
              {service?.requiresApproval && <p>The business approves each request for this service.</p>}
              {startAt && <p>Times are in {zoneLabel(state.tz)}.</p>}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function AboutCard({ page }: { page: PublicPage }) {
  if (!page.about && !page.address && !page.phone && !page.website) return null;
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle>About</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        {page.about && <p className="whitespace-pre-line break-words leading-relaxed">{page.about}</p>}
        {page.address && (
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0" />
            {page.address}
          </p>
        )}
        {page.phone && (
          <p className="flex items-center gap-2">
            <Phone className="size-4 shrink-0" />
            <a href={`tel:${page.phone}`} className="hover:underline">
              {page.phone}
            </a>
          </p>
        )}
        {page.website && (
          <p className="flex items-center gap-2">
            <Globe className="size-4 shrink-0" />
            <a href={page.website} target="_blank" rel="noreferrer nofollow" className="min-w-0 truncate hover:underline">
              {page.website.replace(/^https?:\/\/(www\.)?|\/$/g, '')}
            </a>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
