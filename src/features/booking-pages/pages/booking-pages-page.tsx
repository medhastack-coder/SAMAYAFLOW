import { useState } from 'react';
import { Link } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Check, Copy, ExternalLink, Link2, Loader2, Plus, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs } from '@/components/ui/tabs';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { BrowserFrame } from '@/components/browser-frame';
import { BRAND_COLORS } from '@/design-system/status';
import { spring } from '@/design-system/motion';
import { cn, copyText } from '@/lib/utils';
import { useBookingLinks, useCreateBookingLink, usePageSettings, useSavePageSettings } from '../hooks';
import type { PageSettings } from '../api';

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      onClick={async () => {
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } else toast.error('Copy failed. Select the text and copy it manually.');
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={done ? 'y' : 'n'} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} className="flex">
          {done ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

function Preview({ s }: { s: PageSettings }) {
  return (
    <BrowserFrame url={s.customDomain}>
      <div className="p-5">
        <div className={cn('gap-4', s.layout === 'Split' ? 'grid grid-cols-2' : 'space-y-4')}>
          <div className={cn(s.layout === 'Minimal' && 'text-center')}>
            <motion.div layout className="h-12 w-12 rounded-lg" style={{ background: s.accent }} transition={spring.gentle} />
            <motion.p key={s.headline} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 text-base font-semibold">
              {s.headline || 'Your headline'}
            </motion.p>
            <p className="text-xs text-muted-foreground">Aura Wellness Studio · San Francisco</p>
            {s.showReviews && (
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                <Star className="size-3 fill-warning text-warning" />
                4.9 (312 reviews)
              </p>
            )}
          </div>
          <div className="space-y-2">
            {['Deep Tissue Massage', 'Physiotherapy', 'Sunrise Yoga'].map((n) => (
              <div key={n} className="flex items-center justify-between rounded-md border p-2 text-xs">
                {n}
                <motion.span className="rounded px-2 py-0.5 text-[10px] font-medium text-white" animate={{ backgroundColor: s.accent }}>
                  Book
                </motion.span>
              </div>
            ))}
          </div>
        </div>
        <AnimatePresence>
          {s.showGallery && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 grid grid-cols-3 gap-2 overflow-hidden">
              {[0, 1, 2].map((i) => (
                <div key={i} className="aspect-video rounded-md bg-muted" />
              ))}
            </motion.div>
          )}
          {s.showFaqs && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 space-y-1 overflow-hidden">
              {['Cancellation policy', 'What to bring'].map((q) => (
                <div key={q} className="rounded-md border px-2 py-1.5 text-xs">
                  {q}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        {!s.removeBranding && <p className="mt-4 text-center text-[10px] text-muted-foreground">Powered by Slotra</p>}
      </div>
    </BrowserFrame>
  );
}

function Designer({ initial }: { initial: PageSettings }) {
  const [s, setS] = useState(initial);
  const save = useSavePageSettings();
  const set = <K extends keyof PageSettings>(k: K, v: PageSettings[K]) => setS((x) => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);

  return (
    <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
      <Card>
        <CardHeaderRow title="Design" />
        <CardContent className="space-y-5">
          <Field label="Accent colour">
            <div className="flex gap-2">
              {BRAND_COLORS.map((c) => (
                <motion.button key={c} whileTap={{ scale: 0.85 }} onClick={() => set('accent', c)} aria-label={`Accent ${c}`} aria-pressed={s.accent === c} className="relative size-8 rounded-full" style={{ background: c }}>
                  {s.accent === c && <motion.span layoutId="accent-ring" transition={spring.snappy} className="absolute -inset-1 rounded-full border-2" style={{ borderColor: c }} />}
                </motion.button>
              ))}
            </div>
          </Field>
          <Field label="Layout">
            <Tabs aria-label="Layout" value={s.layout} onValueChange={(v) => set('layout', v)} items={(['Classic', 'Split', 'Minimal'] as const).map((v) => ({ value: v, label: v }))} className="w-full" />
          </Field>
          <Field label="Headline" htmlFor="pg-headline">
            <Input id="pg-headline" value={s.headline} onChange={(e) => set('headline', e.target.value)} />
          </Field>
          <div className="space-y-3">
            {(
              [
                ['showReviews', 'Show reviews'],
                ['showGallery', 'Show gallery'],
                ['showFaqs', 'Show FAQs'],
                ['removeBranding', 'Remove Slotra branding'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between text-sm">
                {label}
                <Switch checked={s[k]} onCheckedChange={(v) => set(k, v)} />
              </label>
            ))}
          </div>
          <Field label="SEO title" htmlFor="pg-seo">
            <Input id="pg-seo" value={s.seoTitle} onChange={(e) => set('seoTitle', e.target.value)} />
          </Field>
          <Field label="Meta description" htmlFor="pg-meta" hint={`${s.metaDescription.length}/160`}>
            <Textarea id="pg-meta" rows={2} maxLength={160} value={s.metaDescription} onChange={(e) => set('metaDescription', e.target.value)} />
          </Field>
          <Field label="Custom domain" htmlFor="pg-domain" aside={<Badge variant="outline" className="text-success">Verified</Badge>}>
            <Input id="pg-domain" value={s.customDomain} onChange={(e) => set('customDomain', e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={!dirty} onClick={() => setS(initial)}>
              Discard
            </Button>
            <Button disabled={!dirty || save.isPending} onClick={() => save.mutate(s)}>
              {save.isPending && <Loader2 className="animate-spin" />}
              Publish
            </Button>
          </div>
        </CardContent>
      </Card>
      <div className="h-fit xl:sticky xl:top-20">
        <Preview s={s} />
      </div>
    </div>
  );
}

function Links() {
  const query = useBookingLinks();
  const create = useCreateBookingLink();
  const embed = '<script src="https://embed.slotra.app/v1.js" data-page="aura-wellness" async></script>';
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeaderRow
          title="Links"
          description="Share a page, a service or one provider."
          action={
            <Button variant="outline" size="sm" disabled={create.isPending} onClick={() => create.mutate(undefined, { onSuccess: () => toast.success('One-time link created') })}>
              <Plus />
              One-time link
            </Button>
          }
        />
        <CardContent>
          <QueryState query={query}>
            {(links) => (
              <div className="divide-y">
                <AnimatePresence initial={false}>
                  {links.map((l) => (
                    <motion.div key={l.id} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="flex items-center gap-3 overflow-hidden py-2.5">
                      <Link2 className="size-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{l.name}</p>
                        <p className="truncate font-mono text-xs text-muted-foreground">{l.url}</p>
                      </div>
                      <Badge variant="secondary">{l.kind}</Badge>
                      <CopyButton text={`https://${l.url}`} label={`Copy ${l.name} link`} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </QueryState>
        </CardContent>
      </Card>
      <Card>
        <CardHeaderRow
          title="Embed on your website"
          description="Paste this before </body>. Works with WordPress, Webflow and Wix."
          action={
            <Button variant="ghost" size="sm" asChild>
              <Link to="/book/aura-wellness" target="_blank">
                <ExternalLink />
                Open page
              </Link>
            </Button>
          }
        />
        <CardContent>
          <div className="flex items-start gap-2 rounded-lg bg-muted p-3">
            <code className="flex-1 break-all font-mono text-xs">{embed}</code>
            <CopyButton text={embed} label="Copy embed code" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function BookingPagesPage() {
  const query = usePageSettings();
  return (
    <>
      <PageHeader title="Booking pages" description="Design your public page and share links." />
      <QueryState query={query}>{(s) => <Designer key={query.dataUpdatedAt} initial={s} />}</QueryState>
      <Links />
    </>
  );
}
