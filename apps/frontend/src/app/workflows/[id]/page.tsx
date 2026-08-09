'use client';
import { useCallback, useState, useEffect } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { TriggerNode } from '../../../components/canvas/TriggerNode';
import { ActionNode } from '../../../components/canvas/ActionNode';
import ExecutionHistory from '../../../components/ExecutionHistory';
import { useParams } from 'next/navigation';
import { gql } from '@apollo/client';
import { useMutation, useSubscription } from '@apollo/client/react';

const SAVE_WORKFLOW_VERSION = gql`
  mutation SaveWorkflowVersion($workflowId: String!, $nodes: [NodeInput!]!, $edges: [EdgeInput!]!) {
    saveWorkflowVersion(workflowId: $workflowId, nodes: $nodes, edges: $edges) {
      id
      version
      isPublished
    }
  }
`;

const EXECUTION_SUBSCRIPTION = gql`
  subscription ExecutionUpdated($workflowId: String!) {
    executionUpdated(workflowId: $workflowId) {
      executionId
      workflowId
      status
      stepResults
    }
  }
`;

const nodeTypes = {
  trigger: TriggerNode,
  action: ActionNode,
};

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'trigger',
    position: { x: 250, y: 50 },
    data: { label: 'GitHub Push', description: 'When code is pushed' },
  },
  {
    id: '2',
    type: 'action',
    position: { x: 250, y: 250 },
    data: { label: 'Send Slack Message', description: '#engineering channel' },
  },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
];

export default function WorkflowCanvasPage() {
  const params = useParams();
  const [mounted, setMounted] = useState(false);
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const [saveWorkflow, { loading: saving }] = useMutation(SAVE_WORKFLOW_VERSION);
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [executionState, setExecutionState] = useState<any>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useSubscription(EXECUTION_SUBSCRIPTION, {
    variables: { workflowId: params?.id || 'temp-id' },
    onData: ({ data }) => {
      const update = data.data.executionUpdated;
      if (update) {
        setExecutionState(update);
        
        // Update nodes visually based on stepResults
        setNodes((nds) => nds.map((n) => {
          const stepResult = update.stepResults?.[n.id];
          if (stepResult) {
            return {
              ...n,
              data: {
                ...n.data,
                status: stepResult.status, // e.g., 'SUCCESS', 'RUNNING'
              },
              style: {
                ...n.style,
                border: stepResult.status === 'SUCCESS' ? '2px solid green' : '2px solid orange',
                boxShadow: stepResult.status === 'SUCCESS' ? '0 0 10px rgba(0, 255, 0, 0.5)' : '0 0 10px rgba(255, 165, 0, 0.5)'
              }
            };
          }
          return n;
        }));
      }
    }
  });

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedNode(node);
  }, []);

  const handlePublish = async () => {
    try {
      const formattedNodes = nodes.map(n => ({
        id: n.id,
        type: n.type || 'default',
        positionX: n.position.x,
        positionY: n.position.y,
        data: JSON.stringify(n.data)
      }));

      const formattedEdges = edges.map(e => ({
        id: e.id,
        sourceId: e.source,
        targetId: e.target,
        sourceHandle: e.sourceHandle || null,
        targetHandle: e.targetHandle || null,
      }));

      await saveWorkflow({
        variables: {
          workflowId: params?.id || 'temp-id',
          nodes: formattedNodes,
          edges: formattedEdges
        }
      });
      alert('Workflow saved successfully!');
    } catch (error: any) {
      alert('Failed to save workflow: ' + error.message);
    }
  };

  if (!mounted) {
    return <div className="h-screen w-full flex items-center justify-center bg-gray-50 text-gray-500">Loading Canvas...</div>;
  }

  return (
    <div className="h-screen w-full flex flex-col bg-gray-50 text-black">
      <div className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6">
        <h1 className="text-xl font-bold text-gray-800">Workflow: {params?.id}</h1>
        <div className="space-x-4 flex items-center">
          {executionState && (
            <span className={`text-sm font-medium mr-4 ${executionState.status === 'COMPLETED' ? 'text-green-600' : 'text-orange-600'}`}>
              Execution: {executionState.status}
            </span>
          )}
          <button className="text-gray-600 hover:text-gray-900 font-medium px-4">Test Workflow</button>
          <button 
            onClick={handlePublish}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2 px-6 rounded shadow-sm transition-colors"
          >
            {saving ? 'Publishing...' : 'Publish'}
          </button>
        </div>
      </div>
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar for Component Library */}
        <div className="w-72 bg-white border-r border-gray-200 p-4 overflow-y-auto shadow-sm z-10">
          <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Triggers</h2>
          <div className="space-y-3 mb-8">
            <div className="p-3 border border-purple-200 rounded cursor-grab bg-purple-50 hover:bg-purple-100 transition-colors flex items-center space-x-3">
              <span className="text-purple-600">⚡</span>
              <div className="font-medium text-gray-800 text-sm">Webhook</div>
            </div>
            <div className="p-3 border border-purple-200 rounded cursor-grab bg-purple-50 hover:bg-purple-100 transition-colors flex items-center space-x-3">
              <span className="text-purple-600">⏱️</span>
              <div className="font-medium text-gray-800 text-sm">Schedule</div>
            </div>
          </div>
          
          <h2 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">Actions</h2>
          <div className="space-y-3">
            <div className="p-3 border border-blue-200 rounded cursor-grab bg-blue-50 hover:bg-blue-100 transition-colors flex items-center space-x-3">
              <span className="text-blue-600">▶</span>
              <div className="font-medium text-gray-800 text-sm">HTTP Request</div>
            </div>
            <div className="p-3 border border-blue-200 rounded cursor-grab bg-blue-50 hover:bg-blue-100 transition-colors flex items-center space-x-3">
              <span className="text-blue-600">▶</span>
              <div className="font-medium text-gray-800 text-sm">Slack Message</div>
            </div>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 h-full relative">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            nodeTypes={nodeTypes}
            fitView
            className="bg-gray-50"
          >
            <Controls />
            <MiniMap 
              nodeColor={(node) => {
                switch (node.type) {
                  case 'trigger':
                    return '#a855f7'; // purple-500
                  case 'action':
                    return '#3b82f6'; // blue-500
                  default:
                    return '#9ca3af'; // gray-400
                }
              }}
            />
            <Background gap={16} size={1} />
          </ReactFlow>
        </div>

        {/* Right Sidebar for Configuration or History */}
        <div className="w-80 bg-white border-l border-gray-200 p-6 overflow-y-auto shadow-sm z-10 flex flex-col">
          {selectedNode ? (
            <>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-lg font-bold text-gray-800">Configuration</h2>
                <button onClick={() => setSelectedNode(null)} className="text-gray-400 hover:text-gray-600">
                  ✕
                </button>
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Node ID</label>
                <input type="text" disabled value={selectedNode.id} className="w-full bg-gray-100 p-2 rounded text-gray-500 border border-gray-200 text-sm" />
              </div>

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Label</label>
                <input 
                  type="text" 
                  value={(selectedNode.data.label as string) || ''} 
                  onChange={(e) => {
                    const val = e.target.value;
                    setNodes((nds) => nds.map((n) => n.id === selectedNode.id ? { ...n, data: { ...n.data, label: val } } : n));
                    setSelectedNode({ ...selectedNode, data: { ...selectedNode.data, label: val } });
                  }}
                  className="w-full p-2 border border-gray-300 rounded focus:ring-blue-500 focus:border-blue-500" 
                />
              </div>

              {selectedNode.type === 'trigger' && (
                <div className="mt-8 bg-purple-50 p-4 rounded-lg border border-purple-100">
                  <h3 className="text-sm font-bold text-purple-800 mb-2">Webhook URL</h3>
                  <p className="text-xs text-purple-600 mb-2">Send POST requests to this URL to trigger this workflow.</p>
                  <div className="flex items-center space-x-2">
                    <input type="text" readOnly value={`https://api.platform.com/v1/webhooks/${params?.id}`} className="flex-1 bg-white p-2 rounded text-xs border border-purple-200" />
                    <button className="bg-purple-600 hover:bg-purple-700 text-white p-2 rounded text-xs">Copy</button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1">
              <h2 className="text-lg font-bold text-gray-800 mb-2">Workflow Activity</h2>
              <p className="text-xs text-gray-500 mb-6">Select a node on the canvas to configure it, or monitor execution history below.</p>
              <ExecutionHistory workflowId={(params?.id as string) || 'temp-id'} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
