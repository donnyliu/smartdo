export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export interface SubTask {
  id: string;
  title: string;
  isCompleted: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  dueDate?: string; // ISO Date string YYYY-MM-DD
  isCompleted: boolean;
  subTasks: SubTask[];
  createdAt: number;
}

export interface AIParseResult {
  title: string;
  description?: string;
  priority: Priority;
  dueDate?: string;
  subTasks?: string[];
}