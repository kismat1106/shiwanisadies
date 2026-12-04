# Shiwanisadies development

- Read DESIGN_BRIEF.md before making any design or architecture change. Consult REFERENCES.md for the intended interactions and PLANS.md for the phase and its acceptance checks.
- Start with the existing checkout, preserve functioning entry points and the original logo, and make a Git checkpoint before major changes. Introduce tooling only when the required interaction needs it.
- Study the live reference for each interaction in a browser. Record observed behavior and discrepancies in REFERENCES.md. Implement the choreography defined in the brief and verify it visually before advancing.
- Keep interaction logic separate from content. Place new website modules under src/ and keep research imagery under assets/references/. Use only verified business details and approved media for the public showroom.
- Test keyboard navigation, reduced motion, narrow viewports, touch, and graphics fallbacks as each phase lands. Update PLANS.md with actual results and blockers.
