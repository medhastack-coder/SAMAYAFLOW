
# APPOINTMENT SAAS FRONTEND

## PROJECT
Multi-purpose appointment SaaS.

## TECHNOLOGY
- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- React Router
- TanStack Query
- Zustand
- React Hook Form
- Zod
- Axios
- Lucide React
- Motion (motion.dev, `motion/react`) for animation
- Recharts for charts

## ARCHITECTURE
- Feature-based architecture.
- Modular frontend structure.
- Separate portal layouts.
- Shared design system.
- Reusable components.
- Centralized API client.

## PORTALS
- Super Admin
- Business Admin
- Staff
- Customer

## FOLDER RULES
- Business logic belongs to features.
- Shared UI belongs to components.
- shadcn primitives belong to components/ui.
- Design tokens belong to design-system.
- Global state belongs to stores.
- API client belongs to services/api.
- Feature-specific API requests belong to feature services.

## COMPONENT RULES
- Use functional components.
- Use TypeScript.
- Keep components small and focused.
- Avoid duplicated code.
- Avoid unnecessary props.
- Avoid large monolithic files.
- Separate reusable and business-specific UI.

## STYLING
- Use Tailwind CSS.
- Use CSS variables.
- Use the shared design system.
- Support responsive layouts.
- Support light and dark themes.
- Avoid unnecessary inline styles.

## MOTION
- Use the motion tokens and variants in design-system/motion.ts.
- Use components/motion (Reveal, StaggerGroup, AnimatedNumber, AnimatedOutlet) before writing new animation code.
- MotionConfig respects the user's reduced-motion setting; do not bypass it.

## STATE MANAGEMENT
- TanStack Query for API state.
- Zustand for global client state.
- React Hook Form for forms.
- Zod for validation.
- URL search params for shareable filters.

## MODULE SYSTEM
- Maintain a central module registry.
- Support module visibility.
- Support module-based navigation.
- Support module-based routing.
- Respect server-provided permissions.
- Never treat frontend guards as security.

## API RULES
- Use centralized Axios configuration.
- Keep API requests in feature services.
- Use TanStack Query hooks.
- Handle loading and error states.
- Never hardcode API URLs in components.

## AI MODIFICATION RULES
Before changing code:
1. Inspect existing files.
2. Read relevant documentation.
3. Identify affected components.
4. Identify dependencies.
5. Propose changes.

During development:
- Modify only necessary files.
- Preserve existing functionality.
- Do not rewrite unrelated components.
- Reuse existing components.
- Follow existing conventions.

After development:
1. Run TypeScript checks.
2. Run ESLint.
3. Run relevant tests.
4. Check responsive layouts.
5. Update documentation.
6. Explain changed files.

## RESTRICTIONS
- Do not introduce new libraries without justification.
- Do not duplicate components.
- Do not mix API logic and UI logic.
- Do not create unnecessary abstraction layers.
- Do not bypass the design system.
- Do not modify backend files.
