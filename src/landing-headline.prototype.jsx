import { useEffect, useState } from "react";

const examples = [
  ["human activities", "coastal habitats"],
  ["environmental conditions", "coastal resources"],
  ["community vulnerability", "community resources"],
];

export function LandingHeadlinePrototype() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (paused || reduced) return;
    const timer = setInterval(() => {
      if (document.hidden) return;
      setIndex(value => (value + 1) % examples.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [paused, reduced]);

  return <>
    <h1 tabIndex={-1} className="headline-wheel-prototype">
      <span className="sr-only">Explore where pressures and resources overlap.</span>
      <span aria-hidden="true">Explore where <span className="headline-role-row"><span className="headline-role-pill pressure">Pressure</span><span className="headline-wheel pressure">{examples.map(([pressure]) => <span key={pressure} className="headline-wheel-sizer">{pressure}</span>)}<span key={`p-${index}`} className={`headline-wheel-value${paused ? " held" : ""}`}>{examples[index][0]}</span></span></span> {index === 2 ? "overlaps" : "overlap"} with <span className="headline-role-row"><span className="headline-role-pill resource">Resources</span><span className="headline-wheel resource">{examples.map(([, resource]) => <span key={resource} className="headline-wheel-sizer">{resource}.</span>)}<span key={`r-${index}`} className={`headline-wheel-value${paused ? " held" : ""}`}>{examples[index][1]}.</span></span></span></span>
    </h1>
    <p className="sr-only">Compare human activities with coastal habitats, environmental conditions with coastal resources, and community vulnerability with community resources across the Albemarle–Pamlico region.</p>
    <div className="headline-example-note"><span>Possible kinds of overlap · Choose a pairing below.</span>{!reduced && <button type="button" onClick={() => setPaused(value => !value)}>{paused ? "Resume animation" : "Pause animation"}</button>}</div>
  </>;
}
