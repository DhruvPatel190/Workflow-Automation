'use client';
import { gql } from '@apollo/client';
import { useQuery } from '@apollo/client/react';
import { useAuthStore } from '../store/authStore';

const GET_EXECUTIONS = gql`
  query GetExecutions($workflowId: String!) {
    getExecutions(workflowId: $workflowId) {
      executionId
      status
    }
  }
`;

export default function ExecutionHistory({ workflowId }: { workflowId: string }) {
  const token = useAuthStore((state) => state.token);

  const { data, loading } = useQuery(GET_EXECUTIONS, {
    variables: { workflowId },
    skip: !token,
    pollInterval: 5000, // Poll every 5s for new history logs
  });

  if (loading) return <div className="text-gray-500 text-sm mt-4">Loading history...</div>;

  const executions = data?.getExecutions || [];

  return (
    <div className="mt-8">
      <h3 className="text-md font-bold text-gray-800 mb-4">Execution History</h3>
      {executions.length === 0 ? (
        <p className="text-sm text-gray-500">No executions found.</p>
      ) : (
        <ul className="space-y-3">
          {executions.map((exec: any) => (
            <li key={exec.executionId} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg shadow-sm">
              <span className="text-sm font-mono text-gray-600 truncate w-48">{exec.executionId}</span>
              <span className={`px-2 py-1 text-xs font-bold rounded-full ${exec.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-orange-100 text-orange-800'}`}>
                {exec.status}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
