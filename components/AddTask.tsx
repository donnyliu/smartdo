import React, { useState } from 'react';
import { SparklesIcon, PlusIcon } from './Icons';
import { parseTaskIntent } from '../services/geminiService';
import { Priority, AIParseResult } from '../types';

interface AddTaskProps {
  onAddTask: (taskData: AIParseResult) => void;
}

const AddTask: React.FC<AddTaskProps> = ({ onAddTask }) => {
  const [input, setInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Determine if we should use AI (simple heuristic or toggle could be added)
    // Here we use AI if the input is long enough to contain context, or user clicks the "Smart Add" button explicitly
    // For this demo, let's treat the main submit as a "Direct Add" if short, "Smart Add" if user presses the sparkles.
    // But to make it seamless, let's try to be smart:
    
    // Default fallback
    const basicTask: AIParseResult = {
      title: input,
      priority: Priority.MEDIUM,
      subTasks: []
    };
    
    onAddTask(basicTask);
    setInput('');
  };

  const handleSmartAdd = async () => {
    if (!input.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const result = await parseTaskIntent(input);
      onAddTask(result);
      setInput('');
    } catch (e) {
      // Fallback
      onAddTask({ title: input, priority: Priority.MEDIUM });
      setInput('');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="mb-8">
      <form onSubmit={handleSubmit} className="relative group">
        <div className="relative flex items-center">
            <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="添加新任务... (例如: '下周五前完成项目报告，优先级高')"
            className="w-full p-4 pr-32 text-gray-700 bg-white border-2 border-gray-100 rounded-2xl shadow-sm focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all duration-300 placeholder-gray-400"
            disabled={isAnalyzing}
            />
            
            <div className="absolute right-2 flex gap-2">
                <button
                    type="button"
                    onClick={handleSmartAdd}
                    disabled={isAnalyzing || !input.trim()}
                    className={`p-2 rounded-xl flex items-center gap-1 transition-all duration-200 ${
                        isAnalyzing 
                        ? 'bg-purple-100 text-purple-600 cursor-wait' 
                        : 'bg-purple-50 text-purple-600 hover:bg-purple-100 hover:scale-105 active:scale-95'
                    }`}
                    title="AI 智能识别"
                >
                    <SparklesIcon className={`w-5 h-5 ${isAnalyzing ? 'animate-spin' : ''}`} />
                    <span className="text-xs font-semibold hidden sm:inline">{isAnalyzing ? '分析中...' : '智能识别'}</span>
                </button>

                <button
                    type="submit"
                    disabled={isAnalyzing || !input.trim()}
                    className="p-2 bg-primary text-white rounded-xl hover:bg-indigo-600 hover:scale-105 active:scale-95 transition-all duration-200 shadow-md shadow-primary/30"
                >
                    <PlusIcon className="w-5 h-5" />
                </button>
            </div>
        </div>
      </form>
    </div>
  );
};

export default AddTask;