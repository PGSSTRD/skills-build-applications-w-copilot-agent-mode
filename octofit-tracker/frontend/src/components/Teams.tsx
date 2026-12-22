import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';
import { useApiData } from '../api/useApiData.js';

type TeamsResponse = {
  teams: { name: string; members: string[] }[];
};

function loadTeams() {
  return getJson<TeamsResponse>('/api/teams');
}

export default function Teams() {
  const state = useApiData(loadTeams);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {state.status === 'loading' && <p role="status">Loading teams...</p>}
      {state.status === 'error' && <p role="alert">Unable to load teams: {state.message}</p>}
      {state.status === 'success' && state.data.teams.length === 0 && <p>No teams are available.</p>}
      {state.status === 'success' && state.data.teams.length > 0 && (
        <ul>
          {state.data.teams.map((team) => (
            <li key={team.name}>
              {team.name} ({team.members.length} members)
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
