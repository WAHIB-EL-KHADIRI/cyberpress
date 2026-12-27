## Summary

<!-- Briefly describe what this Pull Request changes and why. -->

Closes #

## Type of Change

- [ ] Bug fix (non-breaking change fixing an issue)
- [ ] New feature / lab / scenario
- [ ] Translation / i18n update
- [ ] UI / UX / 3D / accessibility polish
- [ ] Documentation / CI improvement

## Verification Checklist

- [ ] `cargo fmt --all -- --check` passes cleanly
- [ ] `cargo clippy --workspace --all-targets -- -D warnings` passes with 0 warnings
- [ ] `cargo test -p cyberpress-sim` passes all unit tests
- [ ] `cd web && npx tsc --noEmit && npm run build` passes with 0 errors
- [ ] New UI text supports English (default) & existing i18n keys cleanly
- [ ] 100% isolated local browser simulation (zero external network probes or secrets)

## Screenshots / Notes (Optional)

<!-- Attach before/after screenshots if you modified UI or 3D scenes. -->
