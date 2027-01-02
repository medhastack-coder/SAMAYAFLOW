import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { Check, Copy, ExternalLink, Link2, Loader2, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeaderRow } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { PageHeader } from '@/components/page-header';
import { QueryState } from '@/components/query-state';
import { BrowserFrame } from '@/components/browser-frame';
import { useSession } from '@/features/auth/hooks';
import { useServices } from '@/features/services/hooks';
import { accentVariables } from '@/design-system/accent';
import { BRAND_COLORS } from '@/design-system/status';
import { spring } from '@/design-system/motion';
import { formatMoney } from '@/lib/format';
import { copyText } from '@/lib/utils';
import { ApiError } from '@/services/api/client';
import { pageUrl, usePageSettings, useSavePageSettings } from '../hooks';
import type { PageSettings } from '../api';

const schema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/, 'Use 3 to 63 small letters, numbers and dashes'),
  headline: z.string().trim().max(160),
  about: z.string().trim().max(5000),
  accentColor: z.string(),
  seoTitle: z.string().trim().max(70),
  seoDescription: z.string().trim().max(160),
});
type Values = z.infer<typeof schema>;

const toValues = (s: PageSettings): Values => ({
  slug: s.slug,
  headline: s.headline ?? '',
  about: s.about ?? '',
  accentColor: s.accentColor ?? BRAND_COLORS[0],
  seoTitle: s.seoTitle ?? '',
  seoDescription: s.seoDescription ?? '',
});

const toSettings = (v: Values, published: boolean): PageSettings => ({
  slug: v.slug,
  published,
  headline: v.headline || null,
  about: v.about || null,
  accentColor: v.accentColor,
  seoTitle: v.seoTitle || null,
  seoDescription: v.seoDescription || null,
});

function CopyButton({ text, label }: { text: string; label: string }) {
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

function StatusCard({ saved, dirty }: { saved: PageSettings; dirty: boolean }) {
  const save = useSavePageSettings();
  const toggle = () => save.mutate({ ...saved, published: !saved.published }, { onSuccess: (s) => toast.success(s.published ? 'Your page is online' : 'Your page is offline') });
  const notReady = save.error instanceof ApiError && save.error.code === 'page_not_ready' ? save.error.message : null;
  return (
    <Card className="mb-6">
      <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-medium">
            {saved.published ? 'Customers can book online' : 'Your page is offline'}
            <Badge variant={saved.published ? 'outline' : 'secondary'} className={saved.published ? 'text-success' : undefined}>{saved.published ? 'Online' : 'Offline'}</Badge>
          </p>
          <p className="mt-1 break-all text-sm text-muted-foreground">{pageUrl(saved.slug)}</p>
          {notReady && (
            <p role="alert" className="mt-2 flex items-start gap-2 text-sm text-destructive">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              {notReady}
            </p>
          )}
          {dirty && <p className="mt-2 text-sm text-muted-foreground">Save or discard your changes first.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {saved.published && (
            <Button variant="outline" asChild>
              <a href={`/book/${saved.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink />
                Open page
              </a>
            </Button>
          )}
          <Button variant={saved.published ? 'outline' : 'default'} disabled={dirty || save.isPending} onClick={toggle}>
            {save.isPending && <Loader2 className="animate-spin" />}
            {saved.published ? 'Take offline' : 'Put online'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function Preview({ values }: { values: Values }) {
  const { data: session } = useSession();
  const { data: services } = useServices();
  const name = session?.workspace?.name ?? 'Your business';
  const open = services?.filter((s) => s.active && !s.archived) ?? [];
  return (
    <BrowserFrame url={`${window.location.host}/book/${values.slug}`}>
      <div className="space-y-4 p-5" style={accentVariables(values.accentColor)}>
        <div>
          <p className="break-words text-base font-semibold">{values.headline || `Book at ${name}`}</p>
          {values.headline && <p className="text-xs text-muted-foreground">{name}</p>}
        </div>
        <div className="space-y-2">
          {open.slice(0, 4).map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-3 rounded-md border p-2 text-xs">
              <span className="min-w-0 truncate">{s.name}</span>
              <span className="shrink-0 font-medium">{s.durations[0] && formatMoney(s.durations[0].price, 'Free')}</span>
            </div>
          ))}
          {services && open.length === 0 && <p className="text-xs text-muted-foreground">You have no active services yet.</p>}
          {open.length > 4 && <p className="text-xs text-muted-foreground">and {open.length - 4} more</p>}
        </div>
        <div className="flex justify-end">
          <span className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">Continue</span>
        </div>
        {values.about && <p className="whitespace-pre-line break-words border-t pt-3 text-xs text-muted-foreground">{values.about}</p>}
      </div>
    </BrowserFrame>
  );
}

function Links({ slug }: { slug: string }) {
  const { data: services } = useServices();
  const links = [{ id: 'main', name: 'Booking page', url: pageUrl(slug) }, ...(services ?? []).filter((s) => s.active && !s.archived).map((s) => ({ id: s.id, name: s.name, url: `${pageUrl(slug)}?service=${s.id}` }))];
  return (
    <Card className="mt-6">
      <CardHeaderRow title="Links" description="Share your page, or open it with one service already chosen." />
      <CardContent>
        <div className="divide-y">
          {links.map((l) => (
            <div key={l.id} className="flex items-center gap-3 py-2.5">
              <Link2 className="size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{l.name}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{l.url}</p>
              </div>
              <CopyButton text={l.url} label={`Copy the link for ${l.name}`} />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function Designer({ saved }: { saved: PageSettings }) {
  const save = useSavePageSettings();
  const form = useForm<Values>({ resolver: zodResolver(schema), values: toValues(saved), resetOptions: { keepDirtyValues: true } });
  const { register, setValue, formState } = form;
  const values = { ...toValues(saved), ...useWatch({ control: form.control }) };
  const e = formState.errors;
  const serverErrors = save.error instanceof ApiError ? save.error.fields : undefined;
  const slugChanged = values.slug !== saved.slug;

  const submit = form.handleSubmit((v) =>
    save.mutate(toSettings(v, saved.published), {
      onSuccess: (s) => {
        form.reset(toValues(s));
        toast.success('Booking page saved');
      },
    }),
  );

  return (
    <>
      <StatusCard saved={saved} dirty={formState.isDirty} />
      <div className="grid gap-6 xl:grid-cols-[440px_1fr]">
        <Card>
          <CardHeaderRow title="Your page" />
          <CardContent>
            <form onSubmit={submit} noValidate className="space-y-5">
              <Field
                label="Address"
                htmlFor="pg-slug"
                error={e.slug?.message ?? serverErrors?.slug}
                hint={slugChanged && saved.published ? 'Links you already shared will stop working.' : `${window.location.host}/book/${values.slug}`}
              >
                <Input id="pg-slug" autoCapitalize="none" spellCheck={false} aria-invalid={!!(e.slug ?? serverErrors?.slug)} {...register('slug')} />
              </Field>
              <Field label="Headline" htmlFor="pg-headline" error={e.headline?.message}>
                <Input id="pg-headline" maxLength={160} placeholder="Book your visit" {...register('headline')} />
              </Field>
              <Field label="About your business" htmlFor="pg-about" error={e.about?.message}>
                <Textarea id="pg-about" rows={4} maxLength={5000} {...register('about')} />
              </Field>
              <Field label="Accent colour">
                <div className="flex gap-3">
                  {BRAND_COLORS.map((c) => (
                    <motion.button
                      key={c}
                      type="button"
                      whileTap={{ scale: 0.85 }}
                      onClick={() => setValue('accentColor', c, { shouldDirty: true })}
                      aria-label={`Accent ${c}`}
                      aria-pressed={values.accentColor === c}
                      className="relative size-8 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      style={{ background: c }}
                    >
                      {values.accentColor === c && <motion.span layoutId="accent-ring" transition={spring.snappy} className="absolute -inset-1 rounded-full border-2" style={{ borderColor: c }} />}
                    </motion.button>
                  ))}
                </div>
              </Field>
              <Field label="Title in search results" htmlFor="pg-seo" error={e.seoTitle?.message} hint={`${values.seoTitle.length}/70`}>
                <Input id="pg-seo" maxLength={70} {...register('seoTitle')} />
              </Field>
              <Field label="Description in search results" htmlFor="pg-meta" error={e.seoDescription?.message} hint={`${values.seoDescription.length}/160`}>
                <Textarea id="pg-meta" rows={2} maxLength={160} {...register('seoDescription')} />
              </Field>
              <div className="flex justify-end gap-2">
                <Button variant="ghost" disabled={!formState.isDirty || save.isPending} onClick={() => (form.reset(toValues(saved)), save.reset())}>
                  Discard
                </Button>
                <Button type="submit" disabled={!formState.isDirty || save.isPending}>
                  {save.isPending && <Loader2 className="animate-spin" />}
                  Save
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
        <div className="h-fit min-w-0 xl:sticky xl:top-20">
          <Preview values={values} />
          <Links slug={saved.slug} />
        </div>
      </div>
    </>
  );
}

export default function BookingPagesPage() {
  const query = usePageSettings();
  return (
    <>
      <PageHeader title="Booking page" description="The page where your customers book for themselves." />
      <QueryState query={query}>{(s) => <Designer saved={s} />}</QueryState>
    </>
  );
}
