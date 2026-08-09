import { Handle, Position, NodeProps } from '@xyflow/react';

export function ActionNode({ data }: NodeProps) {
  return (
    <div className="bg-blue-100 border-2 border-blue-500 rounded-lg p-4 min-w-[200px] shadow-sm">
      <Handle type="target" position={Position.Top} className="w-3 h-3 bg-blue-500" />
      <div className="flex items-center space-x-2">
        <div className="bg-blue-500 text-white p-2 rounded">
          ▶
        </div>
        <div>
          <div className="text-sm font-bold text-gray-800">{data.label as string || 'Action'}</div>
          <div className="text-xs text-gray-500">{data.description as string || 'Performs a task'}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-blue-500" />
    </div>
  );
}
