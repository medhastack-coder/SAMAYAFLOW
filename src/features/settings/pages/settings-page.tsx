import { useSearchParams } from 'react-router';
import { AnimatePresence, motion } from 'motion/react';
import { Building2, Code2, ShieldCheck, UsersRound } from 'lucide-react';
import { Tabs } from '@/components/ui/tabs';
import { PageHeader } from '@/components/page-header';
import { GeneralSettings } from '../components/general-settings';
import { RolesSettings } from '../components/roles-settings';
import { SecuritySettings } from '../components/security-settings';
import { DeveloperSettings } from '../components/developer-settings';

const SECTIONS = {
  general: { label: 'General', icon: Building2, Component: GeneralSettings },
  roles: { label: 'Roles', icon: UsersRound, Component: RolesSettings },
  security: { label: 'Security', icon: ShieldCheck, Component: SecuritySettings },
  developers: { label: 'Developers', icon: Code2, Component: DeveloperSettings },
} as const;
type Section = keyof typeof SECTIONS;

export default function SettingsPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('section');
  const section: Section = raw && raw in SECTIONS ? (raw as Section) : 'general';
  const { Component } = SECTIONS[section];

  return (
    <>
      <PageHeader title="Settings" description="Workspace details, access and developer tools." />
      <Tabs
        className="mb-6"
        aria-label="Settings section"
        value={section}
        onValueChange={(s) => setParams(s === 'general' ? {} : { section: s }, { replace: true })}
        collapseLabels
        items={(Object.keys(SECTIONS) as Section[]).map((s) => ({ value: s, label: SECTIONS[s].label, icon: SECTIONS[s].icon, ariaLabel: SECTIONS[s].label }))}
      />
      <AnimatePresence mode="wait">
        <motion.div key={section} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }} className="max-w-4xl">
          <Component />
        </motion.div>
      </AnimatePresence>
    </>
  );
}
