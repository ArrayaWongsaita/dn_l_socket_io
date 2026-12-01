import { create } from 'zustand';

type LessonState = {
  namespace: string;
};

export const useLesson = create<LessonState>()(() => ({
  namespace: '/lesson31',
}));
