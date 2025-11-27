import React, { useState, useEffect } from 'react';
import { Task, Priority, AIParseResult, SubTask } from './types';
import AddTask from './components/AddTask';
import TaskItem from './components/TaskItem';
import { SortIcon, TrashIcon } from './components/Icons';

// Helper to generate IDs
const generateId = () => crypto.randomUUID();

type SortOption = 'CREATED' | 'PRIORITY' | 'DUE_DATE';

const App: React.FC = () => {
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem('smartdo-tasks');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [filter, setFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('CREATED');

  useEffect(() => {
    localStorage.setItem('smartdo-tasks', JSON.stringify(tasks));
  }, [tasks]);

  const addTask = (data: AIParseResult) => {
    const newTask: Task = {
      id: generateId(),
      title: data.title,
      description: data.description,
      priority: data.priority,
      dueDate: data.dueDate,
      isCompleted: false,
      subTasks: data.subTasks ? data.subTasks.map(st => ({ id: generateId(), title: st, isCompleted: false })) : [],
      createdAt: Date.now(),
    };
    setTasks(prev => [newTask, ...prev]);
  };

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => 
      t.id === id ? { ...t, isCompleted: !t.isCompleted } : t
    ));
  };

  const deleteTask = (id: string) => {
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const clearCompleted = () => {
    if (tasks.some(t => t.isCompleted)) {
        if (window.confirm('确定要清除所有已完成的任务吗？')) {
            setTasks(prev => prev.filter(t => !t.isCompleted));
        }
    }
  };

  const updateSubtasks = (taskId: string, subtasks: SubTask[]) => {
    setTasks(prev => prev.map(t =>
      t.id === taskId ? { ...t, subTasks: subtasks } : t
    ));
  };

  const toggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        subTasks: t.subTasks.map(st =>
          st.id === subtaskId ? { ...st, isCompleted: !st.isCompleted } : st
        )
      };
    }));
  };

  const deleteSubtask = (taskId: string, subtaskId: string) => {
    setTasks(prev => prev.map(t => {
      if (t.id !== taskId) return t;
      return {
        ...t,
        subTasks: t.subTasks.filter(st => st.id !== subtaskId)
      };
    }));
  };

  const filteredTasks = tasks.filter(t => {
    if (filter === 'ACTIVE') return !t.isCompleted;
    if (filter === 'COMPLETED') return t.isCompleted;
    return true;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (sortBy === 'PRIORITY') {
      const priorityWeight = { [Priority.HIGH]: 3, [Priority.MEDIUM]: 2, [Priority.LOW]: 1 };
      // Sort by priority desc, then created date desc
      const diff = priorityWeight[b.priority] - priorityWeight[a.priority];
      return diff !== 0 ? diff : b.createdAt - a.createdAt;
    }
    if (sortBy === 'DUE_DATE') {
      // Put tasks with due date first, sorted by date asc (earliest first)
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
      return b.createdAt - a.createdAt;
    }
    // Default CREATED (newest first)
    return b.createdAt - a.createdAt;
  });

  // Calculate stats
  const activeCount = tasks.filter(t => !t.isCompleted).length;
  const completedCount = tasks.filter(t => t.isCompleted).length;
  
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-primary/20">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {/* Header */}
        <header className="mb-8 flex justify-between items-end">
            <div>
                <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
                Smart<span className="text-primary">Do</span>
                </h1>
                <p className="text-slate-500">
                    今天还有 <strong className="text-primary">{activeCount}</strong> 个任务待完成。
                </p>
            </div>
        </header>

        {/* Add Task Area */}
        <AddTask onAddTask={addTask} />

        {/* Toolbar: Filters & Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 hide-scrollbar">
                {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((f) => (
                    <button
                        key={f}
                        onClick={() => setFilter(f)}
                        className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                            filter === f 
                            ? 'bg-slate-900 text-white shadow-md' 
                            : 'bg-white text-slate-500 hover:bg-slate-100 border border-transparent hover:border-slate-200'
                        }`}
                    >
                        {f === 'ALL' && '全部'}
                        {f === 'ACTIVE' && '进行中'}
                        {f === 'COMPLETED' && '已完成'}
                    </button>
                ))}
            </div>

            <div className="flex items-center gap-3">
                 {/* Sort Dropdown */}
                 <div className="relative group">
                    <button className="flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-slate-200 text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                        <SortIcon className="w-4 h-4" />
                        <span>
                            {sortBy === 'CREATED' && '按创建时间'}
                            {sortBy === 'PRIORITY' && '按优先级'}
                            {sortBy === 'DUE_DATE' && '按截止日期'}
                        </span>
                    </button>
                    <div className="absolute right-0 top-full mt-1 w-40 bg-white rounded-xl shadow-xl border border-slate-100 py-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
                        <button onClick={() => setSortBy('CREATED')} className={`w-full text-left px-4 py-2 text-sm ${sortBy === 'CREATED' ? 'bg-indigo-50 text-primary' : 'text-slate-600 hover:bg-slate-50'}`}>最新创建</button>
                        <button onClick={() => setSortBy('PRIORITY')} className={`w-full text-left px-4 py-2 text-sm ${sortBy === 'PRIORITY' ? 'bg-indigo-50 text-primary' : 'text-slate-600 hover:bg-slate-50'}`}>优先级最高</button>
                        <button onClick={() => setSortBy('DUE_DATE')} className={`w-full text-left px-4 py-2 text-sm ${sortBy === 'DUE_DATE' ? 'bg-indigo-50 text-primary' : 'text-slate-600 hover:bg-slate-50'}`}>截止日期最近</button>
                    </div>
                 </div>

                 {/* Clear Completed */}
                 {completedCount > 0 && (
                    <button 
                        onClick={clearCompleted}
                        className="p-2 text-slate-400 hover:text-danger hover:bg-red-50 rounded-lg transition-colors"
                        title="清除已完成任务"
                    >
                        <TrashIcon className="w-5 h-5" />
                    </button>
                 )}
            </div>
        </div>

        {/* List */}
        <div className="space-y-3">
          {sortedTasks.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-200">
                <div className="text-6xl mb-4">🏝️</div>
                <p className="text-slate-400 text-lg">
                    {filter === 'COMPLETED' ? '还没有完成的任务' : '目前没有任务，享受你的闲暇时光！'}
                </p>
            </div>
          ) : (
            sortedTasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={toggleTask}
                onDelete={deleteTask}
                onUpdateSubtasks={updateSubtasks}
                onToggleSubtask={toggleSubtask}
                onDeleteSubtask={deleteSubtask}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default App;