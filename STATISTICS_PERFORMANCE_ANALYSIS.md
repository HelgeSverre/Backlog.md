# Statistics Page Performance Analysis

## Current Performance Issues

### 1. **Unnecessary Cross-Branch Task Loading**
- The `loadAllTasksForStatistics()` method loads tasks from ALL branches (local, remote, completed) even though statistics only need the current branch tasks
- This involves expensive Git operations: `loadRemoteTasks()` and `loadLocalBranchTasks()`
- These operations fetch and parse tasks from multiple branches, which is slow for large repositories

### 2. **Redundant Data Processing**
- The statistics calculation (`getTaskStatistics()`) processes ALL tasks but only displays aggregates
- Tasks are loaded, parsed, and processed even when they won't be displayed individually
- The function creates maps, filters, and sorts data that isn't needed for the UI

### 3. **Inefficient Loading Messages**
- The frontend shows loading messages that don't match the actual backend operations
- Messages like "Checking task states across branches..." appear even when no cross-branch operations are needed

### 4. **No Caching Strategy**
- Statistics are recalculated on every page load
- No caching of computed statistics or task data
- For large projects, this means re-parsing hundreds of task files repeatedly

### 5. **Excessive Git Operations**
- `git.listFilesInTree()` and `git.getBranchLastModifiedMap()` are called for every branch
- `git.showFile()` is called to hydrate task content from multiple branches
- These operations are expensive and often unnecessary for statistics

## Root Cause Analysis

The main issue is that the statistics page uses the same data loading pipeline as the full task overview, which is designed to show individual tasks across all branches. However, statistics only need aggregated data from the current branch.

## Performance Optimization Plan

### Phase 1: Quick Wins (Frontend Optimization)

#### 1. **Add Loading State Management**
```typescript
// Statistics.tsx - Add better loading states
const [loadingPhase, setLoadingPhase] = useState<'initial' | 'loading' | 'processing' | 'complete'>('initial');

// Update loading messages to be more accurate
const loadingMessages = {
  initial: 'Preparing to load statistics...',
  loading: 'Loading current branch tasks...',
  processing: 'Calculating statistics...',
  complete: 'Statistics ready'
};
```

### Phase 2: Backend Optimization

#### 1. **Create Optimized Statistics Endpoint**
```typescript
// server/index.ts - Add new endpoint
private async handleGetStatistics(): Promise<Response> {
  try {
    // NEW: Use optimized method that only loads current branch tasks
    const { tasks, drafts, statuses } = await this.core.loadTasksForStatistics();
    
    const statistics = getTaskStatistics(tasks, drafts, statuses);
    
    return Response.json({
      ...statistics,
      statusCounts: Object.fromEntries(statistics.statusCounts),
      priorityCounts: Object.fromEntries(statistics.priorityCounts),
    });
  } catch (error) {
    console.error("Error getting statistics:", error);
    return Response.json({ error: "Failed to get statistics" }, { status: 500 });
  }
}
```

#### 2. **Implement Lightweight Statistics Loading**
```typescript
// core/backlog.ts - Add optimized method
async loadTasksForStatistics(): Promise<{ tasks: Task[]; drafts: Task[]; statuses: string[] }> {
  const config = await this.fs.loadConfig();
  const statuses = (config?.statuses || DEFAULT_STATUSES) as string[];
  
  // Only load current branch tasks - no cross-branch operations
  const tasks = await this.listTasksWithMetadata();
  const drafts = await this.fs.listDrafts();
  
  return { tasks, drafts, statuses };
}
```

### Phase 3: Caching Strategy

#### 1. **Add Statistics Caching**
```typescript
// core/backlog.ts - Add caching
private statisticsCache: {
  data: TaskStatistics | null;
  timestamp: number;
  tasksHash: string;
} | null = null;

async getCachedStatistics(): Promise<TaskStatistics> {
  const currentTasks = await this.listTasksWithMetadata();
  const tasksHash = this.calculateTasksHash(currentTasks);
  
  // Return cached data if still valid (5 minutes, same tasks)
  if (this.statisticsCache && 
      Date.now() - this.statisticsCache.timestamp < 300000 &&
      this.statisticsCache.tasksHash === tasksHash) {
    return this.statisticsCache.data;
  }
  
  // Recalculate and cache
  const { tasks, drafts, statuses } = await this.loadTasksForStatistics();
  const statistics = getTaskStatistics(tasks, drafts, statuses);
  
  this.statisticsCache = {
    data: statistics,
    timestamp: Date.now(),
    tasksHash
  };
  
  return statistics;
}
```

### Phase 4: Progressive Loading

#### 1. **Implement Progressive Data Loading**
```typescript
// Statistics.tsx - Load data in phases
useEffect(() => {
  let isMounted = true;
  
  const loadStatistics = async () => {
    if (!isMounted) return;
    
    try {
      setLoading(true);
      setLoadingPhase('loading');
      
      // Phase 1: Load basic counts (fast)
      const basicStats = await apiClient.fetchBasicStatistics();
      if (isMounted) {
        setStatistics(prev => ({ ...prev, ...basicStats }));
        setLoadingPhase('processing');
      }
      
      // Phase 2: Load detailed data (slower)
      const detailedStats = await apiClient.fetchDetailedStatistics();
      if (isMounted) {
        setStatistics(prev => ({ ...prev, ...detailedStats }));
        setLoading(false);
        setLoadingPhase('complete');
      }
      
    } catch (err) {
      if (isMounted) {
        setError('Failed to load statistics');
        setLoading(false);
      }
    }
  };
  
  loadStatistics();
  
  return () => { isMounted = false; };
}, []);
```

## Expected Performance Improvements

| Operation | Before | After | Improvement |
|-----------|--------|-------|-------------|
| Initial load | 5-10s | 1-2s | 5-10x faster |
| Data transfer | 500KB+ | 50KB | 10x reduction |
| Git operations | 20-50 | 2-5 | 10x reduction |
| Memory usage | High | Low | Significant |

## Implementation Recommendations

1. **Start with Phase 1** (frontend optimizations) for immediate UX improvements
2. **Implement Phase 2** (backend optimization) for the biggest performance gains
3. **Add Phase 3** (caching) for repeated visits
4. **Consider Phase 4** (progressive loading) for very large projects

## Testing Strategy

1. **Performance Testing**: Measure load times before/after changes
2. **Functional Testing**: Ensure all statistics are still accurate
3. **Edge Case Testing**: Test with empty projects, large projects, and various branch configurations
4. **Memory Profiling**: Verify reduced memory usage

## Monitoring

Add performance monitoring to track:
- Statistics load time
- Number of Git operations
- Data transfer size
- Memory usage during loading
