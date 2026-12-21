import { CapabilityCard } from './CapabilityCard.js';
import { useApiData } from '../api/useApiData.js';

type ActivitiesResponse = {
  activities: { type: string; minutes: number; points: number }[];
};

export default function Activities() {
  const state = useApiData<ActivitiesResponse>('/api/activities');

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {state.status === 'loading' && <p role="status">Loading activities...</p>}
      {state.status === 'error' && <p role="alert">Unable to load activities: {state.message}</p>}
      {state.status === 'success' && state.data.activities.length === 0 && <p>No activities are available.</p>}
      {state.status === 'success' && state.data.activities.length > 0 && (
        <ul>
          {state.data.activities.map((activity, index) => (
            <li key={`${activity.type}-${index}`}>
              {activity.type}: {activity.minutes} minutes, {activity.points} points
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
