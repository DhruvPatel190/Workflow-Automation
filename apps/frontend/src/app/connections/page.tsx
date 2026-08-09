'use client';
import { useQuery, useMutation, gql } from '@apollo/client';
import { useAuthStore } from '../../store/authStore';
import { useState } from 'react';

const GET_CONNECTIONS = gql`
  query GetConnections($workspaceId: String!) {
    getConnections(workspaceId: $workspaceId) {
      id
      integrationType
      createdAt
    }
  }
`;

const CREATE_CONNECTION = gql`
  mutation CreateConnection($workspaceId: String!, $integrationType: String!, $rawCredentials: String!) {
    createConnection(workspaceId: $workspaceId, integrationType: $integrationType, rawCredentials: $rawCredentials) {
      id
      integrationType
      createdAt
    }
  }
`;

export default function ConnectionsPage() {
  const token = useAuthStore((state) => state.token);
  const [showModal, setShowModal] = useState(false);
  const [integrationType, setIntegrationType] = useState('github');
  const [credentials, setCredentials] = useState('');

  const workspaceId = 'default-workspace-id';

  const { data, loading, refetch } = useQuery(GET_CONNECTIONS, {
    variables: { workspaceId },
    skip: !token,
  });

  const [createConnection, { loading: saving }] = useMutation(CREATE_CONNECTION, {
    onCompleted: () => {
      setShowModal(false);
      setCredentials('');
      refetch();
    },
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await createConnection({
      variables: {
        workspaceId,
        integrationType,
        rawCredentials: credentials,
      },
    });
  };

  if (!token) return null;

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-black">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Connections</h1>
            <p className="text-gray-500 mt-1">Manage your third-party API keys and OAuth tokens.</p>
          </div>
          <button 
            onClick={() => setShowModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition-colors shadow-sm"
          >
            + Add Connection
          </button>
        </div>

        {loading ? (
          <p className="text-gray-500">Loading connections...</p>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Integration</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Created At</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data?.getConnections?.map((conn: any) => (
                  <tr key={conn.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900 capitalize">{conn.integrationType}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">{new Date(conn.createdAt).toLocaleDateString()}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        Connected
                      </span>
                    </td>
                  </tr>
                ))}
                {data?.getConnections?.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                      No connections found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl p-6 w-full max-w-md">
              <h2 className="text-2xl font-bold mb-4">Add Connection</h2>
              <form onSubmit={handleSave}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Integration</label>
                  <select 
                    value={integrationType}
                    onChange={(e) => setIntegrationType(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="github">GitHub</option>
                    <option value="slack">Slack</option>
                    <option value="jira">Jira</option>
                  </select>
                </div>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-1">API Token / Secret</label>
                  <input
                    type="password"
                    value={credentials}
                    onChange={(e) => setCredentials(e.target.value)}
                    required
                    className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter your secret token"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Tokens are encrypted at rest using AES-256-GCM.
                  </p>
                </div>
                <div className="flex justify-end space-x-3">
                  <button 
                    type="button" 
                    onClick={() => setShowModal(false)}
                    className="px-4 py-2 text-gray-700 font-medium hover:bg-gray-100 rounded"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded disabled:opacity-50"
                  >
                    {saving ? 'Saving...' : 'Save Connection'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
