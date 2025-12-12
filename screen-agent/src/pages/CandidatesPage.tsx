import andrej from '../../mock_data/candidates/andrej-karpathy.json';
import jared from '../../mock_data/candidates/jared-summer.json';
import lee from '../../mock_data/candidates/lee-rob.json';
import tanner from '../../mock_data/candidates/tanner-linsley.json';
import theo from '../../mock_data/candidates/theo-browne.json';

type CandidateRole = {
  title: string;
  timeline?: string;
  details?: string;
};

type CandidateExperience = {
  company: string;
  role?: string;
  timeline?: string;
  location?: string;
  details?: string;
  total_duration?: string;
  roles?: CandidateRole[];
};

type Candidate = {
  name: string;
  headline?: string;
  location?: string;
  summary?: string;
  top_skills?: string[];
  languages?: string[];
  experience?: CandidateExperience[];
  education?: Array<{ institution: string; degree?: string }>;
};

const candidates: Candidate[] = [andrej, jared, lee, tanner, theo];

function isProbablyUrl(value: string | undefined): value is string {
  if (!value) return false;
  return value.startsWith('http://') || value.startsWith('https://');
}

function getPrimaryExperienceLine(candidate: Candidate): string | null {
  const exp0 = candidate.experience?.[0];
  if (!exp0) return null;
  if (exp0.role) return `${exp0.role} @ ${exp0.company}`;
  const role0 = exp0.roles?.[0]?.title;
  if (role0) return `${role0} @ ${exp0.company}`;
  return exp0.company ?? null;
}

export default function CandidatesPage() {
  return (
    <div className="min-h-screen w-screen px-6 py-10">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-8">
          <h2 className="text-2xl font-semibold tracking-tight text-white">Candidates</h2>
          <p className="mt-1 text-sm text-neutral-400">
            Mock profiles loaded from <span className="font-mono">mock_data/candidates</span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {candidates.map((c) => {
            const primaryExp = getPrimaryExperienceLine(c);
            const skills = (c.top_skills ?? []).slice(0, 6);

            return (
              <div
                key={c.name}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 shadow-sm backdrop-blur"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="truncate text-lg font-semibold text-white">{c.name}</div>
                    {c.headline && (
                      <div className="mt-1 line-clamp-2 text-sm text-neutral-300">{c.headline}</div>
                    )}
                  </div>

                  <div className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs text-neutral-200">
                    Profile
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-sm">
                  {c.location && (
                    <div className="text-neutral-300">
                      <span className="text-neutral-400">Location:</span> {c.location}
                    </div>
                  )}

                  {primaryExp && (
                    <div className="text-neutral-300">
                      <span className="text-neutral-400">Current:</span> {primaryExp}
                    </div>
                  )}

                  {c.summary && (
                    <div className="text-neutral-300">
                      <span className="text-neutral-400">Summary:</span>{' '}
                      {isProbablyUrl(c.summary) ? (
                        <a
                          className="text-sky-300 underline decoration-sky-300/40 underline-offset-4 hover:text-sky-200"
                          href={c.summary}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {c.summary}
                        </a>
                      ) : (
                        <span className="line-clamp-3">{c.summary}</span>
                      )}
                    </div>
                  )}
                </div>

                {skills.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-medium uppercase tracking-wider text-neutral-400">
                      Top skills
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-neutral-200"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}


