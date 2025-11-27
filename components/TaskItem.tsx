import React, { useState } from 'react';
import { Task, Priority, SubTask } from '../types';
import { CheckIcon, TrashIcon, CalendarIcon, ChevronDownIcon, ChevronUpIcon, BrainCircuitIcon } from './Icons';
import { suggestSubtasks } from '../services/geminiService';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onUpdateSubtasks: (taskId: string, subtasks: SubTask[]) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
}

const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onDelete, onUpdateSubtasks, onToggleSubtask, onDeleteSubtask }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const priorityColors = {
    [Priority.LOW]: 'bg-blue-50 text-blue-600 border-blue-200',
    [Priority.MEDIUM]: 'bg-orange-50 text-orange-600 border-orange-200',
    [Priority.HIGH]: 'bg-red-50 text-red-600 border-red-200',
  };

  const priorityLabels = {
    [Priority.LOW]: '低',
    [Priority.MEDIUM]: '中',
    [Priority.HIGH]: '高',
  };

  const handleGenerateSubtasks = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isGenerating) return;

    setIsGenerating(true);
    setIsExpanded(true); // Open accordion to show loading or results

    try {
      const suggestions = await suggestSubtasks(task.title);
      if (suggestions.length > 0) {
        const newSubtasks: SubTask[] = suggestions.map(s => ({
          id: crypto.randomUUID(),
          title: s,
          isCompleted: false
        }));
        
        // Merge with existing
        onUpdateSubtasks(task.id, [...task.subTasks, ...newSubtasks]);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const progress = task.subTasks.length > 0 
    ? Math.round((task.subTasks.filter(st => st.isCompleted).length / task.subTasks.length) * 100)
    : 0;

  // Simple overdue check: if due date exists, task is not completed, and due date is strictly less than today (local string compare works for YYYY-MM-DD)
  const today = new Date().toISOString().split('T')[0];
  const isOverdue = task.dueDate && !task.isCompleted && task.dueDate < today;

  return (
    <div className={`mb-4 bg-white rounded-2xl border transition-all duration-300 ${task.isCompleted ? 'border-gray-100 opacity-60' : 'border-gray-100 hover:border-primary/30 hover:shadow-lg'}`}>
      
      {/* Main Task Row */}
      <div className="p-4 flex items-start gap-4 cursor-pointer" onClick={() => setIsExpanded(!isExpanded)}>
        {/* Checkbox */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}
          className={`mt-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors duration-200 ${
            task.isCompleted 
              ? 'bg-secondary border-secondary text-white' 
              : 'border-gray-300 hover:border-primary text-transparent'
          }`}
        >
          <CheckIcon className="w-4 h-4" />
        </button>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className={`text-lg font-medium text-gray-800 break-words ${task.isCompleted ? 'line-through text-gray-400' : ''}`}>
              {task.title}
            </h3>
            <span className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${priorityColors[task.priority]}`}>
              {priorityLabels[task.priority]}
            </span>
          </div>
          
          {task.description && (
            <p className="text-gray-500 text-sm mb-2">{task.description}</p>
          )}

          <div className="flex items-center gap-4 text-xs text-gray-400">
            {task.dueDate && (
              <div className={`flex items-center gap-1 ${isOverdue ? 'text-red-500 font-medium' : ''}`}>
                <CalendarIcon className="w-3 h-3" />
                <span>{task.dueDate} {isOverdue ? '(已逾期)' : ''}</span>
              </div>
            )}
            {task.subTasks.length > 0 && (
                <div className="flex items-center gap-1">
                    <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className="h-full bg-secondary transition-all duration-500" style={{ width: `${progress}%` }} />
                    </div>
                    <span>{progress}%</span>
                </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
             <button
                onClick={handleGenerateSubtasks}
                className={`p-2 rounded-lg transition-colors ${
                  isGenerating ? 'bg-indigo-50 text-indigo-400' : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                }`}
                title="AI 生成子任务"
              >
                <BrainCircuitIcon className={`w-5 h-5 ${isGenerating ? 'animate-pulse' : ''}`} />
              </button>

             <button
                onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                className="p-2 text-gray-400 hover:text-danger hover:bg-red-50 rounded-lg transition-colors"
              >
                <TrashIcon className="w-5 h-5" />
              </button>
            
            <button className="p-1 text-gray-300">
               {isExpanded ? <ChevronUpIcon className="w-5 h-5" /> : <ChevronDownIcon className="w-5 h-5" />}
            </button>
        </div>
      </div>

      {/* Expanded Details / Subtasks */}
      {isExpanded && (
        <div className="border-t border-gray-50 bg-gray-50/50 p-4 rounded-b-2xl">
           <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-gray-500">子任务 ({task.subTasks.length})</span>
              {task.subTasks.length === 0 && !isGenerating && (
                  <button onClick={handleGenerateSubtasks} className="text-xs text-primary font-medium hover:underline">
                      AI 帮我拆解任务
                  </button>
              )}
           </div>

           {isGenerating && task.subTasks.length === 0 && (
               <div className="text-sm text-gray-400 italic animate-pulse">正在思考如何拆解任务...</div>
           )}

           <div className="space-y-2">
             {task.subTasks.map(sub => (
               <div key={sub.id} className="flex items-center gap-3 pl-2 group">
                  <button
                    onClick={() => onToggleSubtask(task.id, sub.id)}
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                        sub.isCompleted ? 'bg-secondary border-secondary text-white' : 'border-gray-300 bg-white'
                    }`}
                  >
                    {sub.isCompleted && <CheckIcon className="w-3 h-3" />}
                  </button>
                  <span className={`text-sm flex-1 ${sub.isCompleted ? 'text-gray-400 line-through' : 'text-gray-700'}`}>
                      {sub.title}
                  </span>
                  
                  {/* Delete Subtask Button - Visible on Hover */}
                  <button
                    onClick={() => onDeleteSubtask(task.id, sub.id)}
                    className="p-1 text-gray-300 hover:text-danger hover:bg-red-50 rounded opacity-0 group-hover:opacity-100 transition-all"
                    title="删除子任务"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
               </div>
             ))}
           </div>
        </div>
      )}
    </div>
  );
};

export default TaskItem;