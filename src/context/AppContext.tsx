import React, { createContext, useContext, useState, ReactNode, useCallback, useRef } from 'react';
import { AppState, SlideJumpTarget, TopicId } from '../types';
import { roadmap } from '../data/roadmap';

interface AppContextType extends AppState {
  setCurrentTopic: (id: TopicId) => void;
  jumpToSlide: (id: TopicId, slide: number) => void;
  clearSlideJump: () => void;
  markCompleted: (id: TopicId) => void;
  toggleTeacherMode: () => void;
  toggleRevealAnswers: () => void;
  togglePointerMode: () => void;
  toggleDrawMode: () => void;
  nextTopic: () => void;
  prevTopic: () => void;
  completeChapter: () => void;
  restartChapter: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentTopicId, setCurrentTopicId] = useState<TopicId>('page-1');
  const [completedTopics, setCompletedTopics] = useState<TopicId[]>([]);
  const [isTeacherMode, setIsTeacherMode] = useState(true);
  const [revealAnswers, setRevealAnswers] = useState(false);
  const [isPointerMode, setIsPointerMode] = useState(false);
  const [isDrawMode, setIsDrawMode] = useState(false);
  const [chapterCompleted, setChapterCompleted] = useState(false);
  const [pendingSlideJump, setPendingSlideJump] = useState<SlideJumpTarget | null>(null);
  const jumpNonceRef = useRef(0);

  const setCurrentTopic = useCallback((id: TopicId) => {
    setChapterCompleted(false);
    setCurrentTopicId(id);
    setRevealAnswers(false);
    setPendingSlideJump(null);
  }, []);

  const jumpToSlide = useCallback((id: TopicId, slide: number) => {
    jumpNonceRef.current += 1;
    setChapterCompleted(false);
    setCurrentTopicId(id);
    setRevealAnswers(false);
    setPendingSlideJump({ topicId: id, slide, nonce: jumpNonceRef.current });
  }, []);

  const clearSlideJump = useCallback(() => {
    setPendingSlideJump(null);
  }, []);

  const markCompleted = useCallback((id: TopicId) => {
    setCompletedTopics((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }, []);

  const nextTopic = useCallback(() => {
    setChapterCompleted(false);
    setPendingSlideJump(null);
    setCurrentTopicId((curr) => {
      const currentIndex = roadmap.findIndex((t) => t.id === curr);
      if (currentIndex < roadmap.length - 1) {
        setCompletedTopics((prev) => (prev.includes(curr) ? prev : [...prev, curr]));
        setRevealAnswers(false);
        return roadmap[currentIndex + 1].id;
      }
      return curr;
    });
  }, []);

  const prevTopic = useCallback(() => {
    setChapterCompleted(false);
    setPendingSlideJump(null);
    setCurrentTopicId((curr) => {
      const currentIndex = roadmap.findIndex((t) => t.id === curr);
      if (currentIndex > 0) {
        setRevealAnswers(false);
        return roadmap[currentIndex - 1].id;
      }
      return curr;
    });
  }, []);

  const completeChapter = useCallback(() => {
    setCompletedTopics((prev) => (prev.includes('page-12') ? prev : [...prev, 'page-12']));
    setChapterCompleted(true);
    setRevealAnswers(false);
    setPendingSlideJump(null);
  }, []);

  const restartChapter = useCallback(() => {
    setChapterCompleted(false);
    setCurrentTopicId('page-1');
    setRevealAnswers(false);
    setPendingSlideJump(null);
  }, []);

  const toggleTeacherMode = useCallback(() => setIsTeacherMode((v) => !v), []);
  const toggleRevealAnswers = useCallback(() => setRevealAnswers((v) => !v), []);
  const togglePointerMode = useCallback(() => setIsPointerMode((v) => !v), []);
  const toggleDrawMode = useCallback(() => setIsDrawMode((v) => !v), []);

  return (
    <AppContext.Provider
      value={{
        currentTopicId,
        completedTopics,
        isTeacherMode,
        revealAnswers,
        isPointerMode,
        isDrawMode,
        chapterCompleted,
        pendingSlideJump,
        setCurrentTopic,
        jumpToSlide,
        clearSlideJump,
        markCompleted,
        toggleTeacherMode,
        toggleRevealAnswers,
        togglePointerMode,
        toggleDrawMode,
        nextTopic,
        prevTopic,
        completeChapter,
        restartChapter,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
