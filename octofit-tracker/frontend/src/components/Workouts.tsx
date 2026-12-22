import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';

type WorkoutsResponse = {
  suggestions: { title: string; reason: string }[];
};

const userEmail = 'mona@example.com';

function loadWorkoutSuggestions() {
  return getJson<WorkoutsResponse>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`);
}

export default function Workouts() {
  const state = useApiData(loadWorkoutSuggestions);

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
      {state.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
      {state.status === 'error' && <p role="alert">Unable to load workout suggestions: {state.message}</p>}
      {state.status === 'success' && state.data.suggestions.length === 0 && <p>No workout suggestions are available.</p>}
      {state.status === 'success' && state.data.suggestions.length > 0 && (
        <ul>
          {state.data.suggestions.map((suggestion) => (
            <li key={suggestion.title}>
              <strong>{suggestion.title}</strong>: {suggestion.reason}
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
