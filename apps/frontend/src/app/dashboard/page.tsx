'use client';
import { useQuery, gql } from '@apollo/client';
import { useAuthStore } from '../../store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const GET_WORKFLOWS = gql`
  query GetWorkflows($workspaceId: String!) {
    getWorkflows(workspaceId: $workspaceId) {
      id
      name
      description
      isActive
    }
  }
`;

export default function DashboardPage() {
  const token = useAuthStore((state) => state.token);
  const router = useRouter();

  useEffect(() => {
    if (!token) {
      router.push('/login');
    }
  }, [token, router]);

  const { data, loading, error } = useQuery(GET_WORKFLOWS, {
    variables: { workspaceId: 'default-workspace-id' }, // Placeholder for actual logic
    skip: !token,
  });

  if (!token) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-black">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900">Workflows</h1>
          <button className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition-colors shadow-sm">
            + New Workflow
          </button>
        </div>

        {loading && <p className="text-gray-500 text-lg">Loading workflows...</p>}
        {error && <p className="text-red-500 bg-red-100 p-4 rounded border border-red-200">Error loading workflows: {error.message}</p>}

        {!loading && !error && data?.getWorkflows?.length === 0 && (
          <div className="bg-white p-12 text-center rounded-xl shadow-sm border border-gray-200">
            <h3 className="text-2xl font-medium text-gray-700 mb-2">No workflows found</h3>
            <p className="text-gray-500 mb-6">Create your first workflow to get started with automation.</p>
            <button className="bg-blue-100 text-blue-700 hover:bg-blue-200 font-medium py-2 px-6 rounded transition-colors">
              Create Workflow
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.getWorkflows?.map((wf: any) => (
            <div key={wf.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition-shadow cursor-pointer">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-semibold text-gray-900">{wf.name}</h3>
                <span className={`px-2 py-1 text-xs rounded-full font-medium ${wf.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                  {wf.isActive ? 'Active' : 'Draft'}
                </span>
              </div>
              <p className="text-gray-500 mb-4 h-12 overflow-hidden">{wf.description || 'No description provided.'}</p>
              <div className="flex justify-end mt-4 pt-4 border-t border-gray-100">
                <button className="text-blue-600 hover:text-blue-800 text-sm font-medium">Edit Canvas &rarr;</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
