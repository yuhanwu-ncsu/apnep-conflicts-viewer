export function sourceCreditParts(credit) {
  const parts = credit.split(" — ");
  // Unfamiliar or ambiguous credits stay intact instead of guessing their structure.
  if (parts.length !== 2 || parts.some(part => !part.trim())) return { title: credit };
  const [publisher, text] = parts;
  const [title, ...details] = text.split(" · ");
  if (!title.trim() || details.some(part => !part.trim())) return { title: credit };
  return { publisher, title, details: details.join(" · ") };
}
