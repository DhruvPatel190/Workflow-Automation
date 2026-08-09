import { Handle, Position, NodeProps } from '@xyflow/react';

export function TriggerNode({ data }: NodeProps) {
  return (
    <div className="bg-purple-100 border-2 border-purple-500 rounded-lg p-4 min-w-[200px] shadow-sm">
      <div className="flex items-center space-x-2">
        <div className="bg-purple-500 text-white p-2 rounded">
          ⚡
        </div>
        <div>
          <div className="text-sm font-bold text-gray-800">{data.label as string || 'Trigger'}</div>
          <div className="text-xs text-gray-500">{data.description as string || 'Starts the workflow'}</div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="w-3 h-3 bg-purple-500" />
    </div>
  );
}
