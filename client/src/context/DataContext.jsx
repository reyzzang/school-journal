import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dashboardApi, homeworkApi, journalApi, scheduleApi } from '../api/endpoints';
import { getApiErrorMessage } from '../api/client';
import { useAuth } from './AuthContext';

const DataContext = createContext(null);

const initialState = {
  dashboard: { data: null, loaded: false, loading: false, error: null },
  entries: { data: [], loaded: false, loading: false, error: null },
  homework: { data: [], loaded: false, loading: false, error: null },
  schedule: { data: [], loaded: false, loading: false, error: null },
  students: { data: [], loaded: false, loading: false, error: null },
};

export const DataProvider = ({ children }) => {
  const { user } = useAuth();
  const userId = user?._id || null;
  const role = user?.role || null;

  const [store, setStore] = useState(initialState);
  const [aiCache, setAiCache] = useState({ summary: null, homeworkDraft: null });

  useEffect(() => {
    setStore(initialState);
    setAiCache({ summary: null, homeworkDraft: null });
  }, [userId]);

  const fetchDashboard = useCallback(async ({ silent = false } = {}) => {
    setStore((prev) => ({
      ...prev,
      dashboard: {
        ...prev.dashboard,
        loading: !silent && !prev.dashboard.loaded,
        error: silent ? prev.dashboard.error : null,
      },
    }));

    try {
      const res = await dashboardApi.get();
      setStore((prev) => ({
        ...prev,
        dashboard: { data: res.data, loaded: true, loading: false, error: null },
      }));
      return res.data;
    } catch (error) {
      const message = getApiErrorMessage(error);
      setStore((prev) => ({
        ...prev,
        dashboard: { ...prev.dashboard, loading: false, error: message },
      }));
      return null;
    }
  }, []);

  const fetchEntries = useCallback(async ({ silent = false } = {}) => {
    setStore((prev) => ({
      ...prev,
      entries: {
        ...prev.entries,
        loading: !silent && !prev.entries.loaded,
        error: silent ? prev.entries.error : null,
      },
    }));

    try {
      const res = await journalApi.getEntries();
      setStore((prev) => ({
        ...prev,
        entries: { data: res.data || [], loaded: true, loading: false, error: null },
      }));
      return res.data || [];
    } catch (error) {
      const message = getApiErrorMessage(error);
      setStore((prev) => ({
        ...prev,
        entries: { ...prev.entries, loading: false, error: message },
      }));
      return null;
    }
  }, []);

  const fetchHomework = useCallback(async ({ silent = false } = {}) => {
    setStore((prev) => ({
      ...prev,
      homework: {
        ...prev.homework,
        loading: !silent && !prev.homework.loaded,
        error: silent ? prev.homework.error : null,
      },
    }));

    try {
      const res = await homeworkApi.getList();
      setStore((prev) => ({
        ...prev,
        homework: { data: res.data || [], loaded: true, loading: false, error: null },
      }));
      return res.data || [];
    } catch (error) {
      const message = getApiErrorMessage(error);
      setStore((prev) => ({
        ...prev,
        homework: { ...prev.homework, loading: false, error: message },
      }));
      return null;
    }
  }, []);

  const fetchSchedule = useCallback(async ({ silent = false } = {}) => {
    setStore((prev) => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        loading: !silent && !prev.schedule.loaded,
        error: silent ? prev.schedule.error : null,
      },
    }));

    try {
      const res = await scheduleApi.get();
      setStore((prev) => ({
        ...prev,
        schedule: { data: res.data || [], loaded: true, loading: false, error: null },
      }));
      return res.data || [];
    } catch (error) {
      const message = getApiErrorMessage(error);
      setStore((prev) => ({
        ...prev,
        schedule: { ...prev.schedule, loading: false, error: message },
      }));
      return null;
    }
  }, []);

  const fetchStudents = useCallback(
    async ({ silent = false } = {}) => {
      if (role !== 'teacher') return [];

      setStore((prev) => ({
        ...prev,
        students: {
          ...prev.students,
          loading: !silent && !prev.students.loaded,
          error: silent ? prev.students.error : null,
        },
      }));

      try {
        const res = await journalApi.getStudents();
        setStore((prev) => ({
          ...prev,
          students: { data: res.data || [], loaded: true, loading: false, error: null },
        }));
        return res.data || [];
      } catch (error) {
        const message = getApiErrorMessage(error);
        setStore((prev) => ({
          ...prev,
          students: { ...prev.students, loading: false, error: message },
        }));
        return null;
      }
    },
    [role]
  );

  // Optimistic mutators for instant UI response
  const upsertEntryLocal = useCallback((entry) => {
    setStore((prev) => {
      const exists = prev.entries.data.some((item) => item._id === entry._id);
      const nextEntries = exists
        ? prev.entries.data.map((item) => (item._id === entry._id ? entry : item))
        : [entry, ...prev.entries.data];

      nextEntries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

      return {
        ...prev,
        entries: { ...prev.entries, data: nextEntries, loaded: true },
      };
    });
  }, []);

  const replaceEntriesLocal = useCallback((list) => {
    setStore((prev) => ({
      ...prev,
      entries: { ...prev.entries, data: list, loaded: true },
    }));
  }, []);

  const removeEntryLocal = useCallback((id) => {
    setStore((prev) => ({
      ...prev,
      entries: {
        ...prev.entries,
        data: prev.entries.data.filter((item) => item._id !== id),
      },
    }));
  }, []);

  const upsertHomeworkLocal = useCallback((item) => {
    setStore((prev) => {
      const exists = prev.homework.data.some((hw) => hw._id === item._id);
      const nextList = exists
        ? prev.homework.data.map((hw) => (hw._id === item._id ? item : hw))
        : [...prev.homework.data, item];

      nextList.sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

      return {
        ...prev,
        homework: { ...prev.homework, data: nextList, loaded: true },
      };
    });
  }, []);

  const replaceHomeworkLocal = useCallback((list) => {
    setStore((prev) => ({
      ...prev,
      homework: { ...prev.homework, data: list, loaded: true },
    }));
  }, []);

  const removeHomeworkLocal = useCallback((id) => {
    setStore((prev) => ({
      ...prev,
      homework: {
        ...prev.homework,
        data: prev.homework.data.filter((item) => item._id !== id),
      },
    }));
  }, []);

  const value = {
    ...store,
    aiCache,
    setAiCache,
    fetchDashboard,
    fetchEntries,
    fetchHomework,
    fetchSchedule,
    fetchStudents,
    upsertEntryLocal,
    replaceEntriesLocal,
    removeEntryLocal,
    upsertHomeworkLocal,
    replaceHomeworkLocal,
    removeHomeworkLocal,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const useData = () => {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
};