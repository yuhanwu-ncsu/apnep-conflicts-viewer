# APNEP coastal and community comparison viewer

This React viewer presents eight spatial comparisons for the Albemarle-Pamlico region. It includes generated comparison records and map tiles, source descriptions, Methods and data-quality explanations.

## Build and preview

Use Node 24.15.0 and npm 11.12.1 with the supplied package-lock.json:

```text
npm ci --no-audit --no-fund
npm run build -- --outDir compiled
python scripts/check-release.py compiled
npm run preview -- --outDir compiled
```

The build validates the existing generated metadata before compiling. It does not recalculate scientific values, regenerate GIS inputs or refit classifications. The Python verifier requires the complete compiled output to match the reviewed release-file hashes, including all notices. A changed file needs a new reviewed inventory; do not bypass a mismatch to deploy an unreviewed build.

The site uses relative asset paths and query-parameter navigation. Serve the entire compiled directory at the slash-terminated project URL. Missing sparse map tiles must return 404, never an HTML application fallback. Do not upload the repository root as the website.

## Deployment

The Pages workflow is manually triggered. It builds with the locked dependencies, verifies exact output and prepares a Pages artifact. Its deploy input defaults to false. Only a run explicitly requesting deployment proceeds to the github-pages environment; configure the github-pages environment and the intended deployment protections before enabling publication. No workflow is triggered by a push in this snapshot.

The workflow targets Linux; a matching local Windows build does not itself prove a Linux build matches. A mismatch fails the upload check. Review the result before changing the reference hashes.

## Scope and interpretation

This is a build-source snapshot with curated runtime source, generated public assets and a read-only metadata checker. The internal scientific acquisition/calculation pipeline, raw GIS archives, test fixtures, browser-test history and QA ledgers are not included. There is no npm test script in this curated snapshot. It is not a zero-setup science-reproduction package or the complete internal test checkout.

All comparisons retain 12,715 canonical H3 IDs. Default map footprints and scientific joint eligibility are different populations. Relative Low/Medium/High levels and mapped overlap do not establish harm, cause or management priority. Missing values and measured zero retain distinct statuses. Detailed definitions, date roles, source links and limitations are in About and Methods. The ferry comparison uses historical low-elevation land and ferry-record indices; it does not establish connected flooding or service disruption.

## Attribution and terms

Creators: Yuhan Wu; Sara Boburka; Bethany Cutts; Georgina Sanchez, all North Carolina State University. Bethany Cutts is Principal Investigator. Original project contributions are CC BY 4.0; see LICENSE and PROJECT-NOTICE.md. Third-party data, software, basemap and image terms remain separate. The built software licenses are in THIRD_PARTY_SOFTWARE_LICENSES.md. Read the project's specific source qualifications; original-contribution licensing does not resolve historical input-notice applicability.

The viewer can be deployed independently of a Phase 2 data deposit. Related Phase 1 work is identified by https://doi.org/10.5281/zenodo.21075002 .
