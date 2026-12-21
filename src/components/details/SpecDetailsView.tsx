import React from 'react';
import { SpecTimelineEvent } from '../../data/types/TimelineEvent';
import { Logger } from '../../utils/logging/Logger';
import { colors } from '../../config/colors';

interface SpecDetailsViewProps {
  event: SpecTimelineEvent;
}

const SpecDetailsView: React.FC<SpecDetailsViewProps> = ({ event }) => {
  // Debug logging using proper Logger
  Logger.debug('UI', 'spec-details', 'SpecDetailsView rendering', {
    eventId: event.id.slice(-20),
    hasStats: !!event.stats,
    hasFullPromptText: !!event.fullPromptText,
    toolInvocations: event.stats?.toolInvocations,
    hasToolTypes: !!event.stats?.toolTypes,
    hasToolCategories: !!event.stats?.toolCategories
  });

  const formatTimestamp = (timestamp: Date) => {
    return new Date(timestamp).toLocaleString();
  };

  const renderToolCategories = () => {
    if (!event.stats?.toolCategories) return null;

    const categories = event.stats.toolCategories;
    const total = categories.search + categories.action + categories.read + categories.write;
    
    if (total === 0) return null;

    return (
      <div className="space-y-2">
        <h4 
          className="text-sm font-medium" 
          style={{ color: 'var(--color-text-secondary-light)' }}
        >
          Tool Categories
        </h4>
        <div className="space-y-1">
          {categories.search > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: colors.accent[400] }}>Search Tools:</span>
              <span style={{ color: 'var(--color-text-primary-light)' }}>{categories.search}</span>
            </div>
          )}
          {categories.read > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: colors.success }}>Read Tools:</span>
              <span style={{ color: 'var(--color-text-primary-light)' }}>{categories.read}</span>
            </div>
          )}
          {categories.write > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: colors.warning }}>Write Tools:</span>
              <span style={{ color: 'var(--color-text-primary-light)' }}>{categories.write}</span>
            </div>
          )}
          {categories.action > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: colors.primary[400] }}>Action Tools:</span>
              <span style={{ color: 'var(--color-text-primary-light)' }}>{categories.action}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderToolTypes = () => {
    if (!event.stats?.toolTypes || Object.keys(event.stats.toolTypes).length === 0) return null;

    return (
      <div className="space-y-2">
        <h4 
          className="text-sm font-medium" 
          style={{ color: 'var(--color-text-secondary-light)' }}
        >
          Specific Tools Used
        </h4>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {Object.entries(event.stats.toolTypes)
            .sort(([,a], [,b]) => b - a)
            .map(([tool, count]) => (
              <div key={tool} className="flex justify-between text-sm">
                <span style={{ color: 'var(--color-text-secondary-light)' }}>{tool}:</span>
                <span style={{ color: 'var(--color-text-primary-light)' }}>{count}</span>
              </div>
            ))
          }
        </div>
      </div>
    );
  };

  const renderWorkflowPatterns = () => {
    if (!event.stats?.workflowPatterns || event.stats.workflowPatterns.length === 0) return null;

    return (
      <div className="space-y-2">
        <h4 
          className="text-sm font-medium" 
          style={{ color: 'var(--color-text-secondary-light)' }}
        >
          Workflow Patterns
        </h4>
        <div className="space-y-1">
          {event.stats.workflowPatterns.map((pattern, index) => (
            <span
              key={index}
              className="inline-block px-2 py-1 text-xs rounded-full mr-1 mb-1"
              style={{
                backgroundColor: colors.accent[600],
                color: colors.accent[100]
              }}
            >
              {pattern}
            </span>
          ))}
        </div>
      </div>
    );
  };

  const renderToolPatterns = () => {
    if (!event.stats?.toolPatterns) return null;

    const patterns = event.stats.toolPatterns;
    const activePatterns = Object.entries(patterns).filter(([, active]) => active);
    
    if (activePatterns.length === 0) return null;

    return (
      <div className="space-y-2">
        <h4 
          className="text-sm font-medium" 
          style={{ color: 'var(--color-text-secondary-light)' }}
        >
          Development Phases
        </h4>
        <div className="space-y-1">
          {activePatterns.map(([phase]) => (
            <span
              key={phase}
              className="inline-block px-2 py-1 text-xs rounded-full mr-1 mb-1"
              style={{
                backgroundColor: colors.success,
                color: colors.surface.light
              }}
            >
              {phase.replace(/([A-Z])/g, ' $1').toLowerCase().replace(/^./, str => str.toUpperCase())}
            </span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="p-8 space-y-6">
      
      {/* Basic Information Card */}
      <div 
        className="rounded-lg p-8 border shadow-lg" 
        style={{ 
          backgroundColor: 'var(--color-surface-elevated-light)',
          borderColor: 'var(--color-border-light)'
        }}
      >
        <h3 
          className="text-lg font-semibold mb-6" 
          style={{ color: 'var(--color-text-primary-light)' }}
        >
          Basic Information
        </h3>
        <div 
          className="p-4 rounded-md" 
          style={{
            backgroundColor: 'var(--color-surface-light)',
            border: `1px solid var(--color-border-light)`
          }}
        >
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span style={{ color: 'var(--color-text-secondary-light)' }}>Timestamp:</span>
              <span style={{ color: 'var(--color-text-primary-light)' }}>
                {formatTimestamp(event.timestamp)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ color: 'var(--color-text-secondary-light)' }}>Spec ID:</span>
              <span 
                className="font-mono text-xs break-all ml-2" 
                style={{ color: colors.accent[400] }}
              >
                {event.specId}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ color: 'var(--color-text-secondary-light)' }}>Version:</span>
              <span style={{ color: 'var(--color-text-primary-light)' }}>
                {event.version}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Title & Description Card */}
      <div 
        className="rounded-lg p-8 border shadow-lg" 
        style={{ 
          backgroundColor: 'var(--color-surface-elevated-light)',
          borderColor: 'var(--color-border-light)'
        }}
      >
        <h3 
          className="text-lg font-semibold mb-6" 
          style={{ color: 'var(--color-text-primary-light)' }}
        >
          Content
        </h3>
        <div className="space-y-4">
          <div>
            <h4 
              className="text-sm font-medium mb-2" 
              style={{ color: 'var(--color-text-secondary-light)' }}
            >
              Title
            </h4>
            <div 
              className="p-4 rounded-md text-sm leading-relaxed" 
              style={{
                backgroundColor: 'var(--color-surface-light)',
                border: `1px solid var(--color-border-light)`,
                color: 'var(--color-text-primary-light)'
              }}
            >
              {event.title}
            </div>
          </div>
          
          {event.description && (
            <div>
              <h4 
                className="text-sm font-medium mb-2" 
                style={{ color: 'var(--color-text-secondary-light)' }}
              >
                Description
              </h4>
              <div 
                className="p-4 rounded-md text-sm leading-relaxed" 
                style={{
                  backgroundColor: 'var(--color-surface-light)',
                  border: `1px solid var(--color-border-light)`,
                  color: 'var(--color-text-primary-light)'
                }}
              >
                {event.description}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Full Prompt Text */}
      {event.fullPromptText && (
        <div>
          <h4 
            className="text-sm font-medium mb-2" 
            style={{ color: 'var(--color-text-secondary-light)' }}
          >
            Full Prompt
          </h4>
          <div 
            className="p-4 rounded-lg text-sm max-h-64 overflow-y-auto" 
            style={{
              backgroundColor: 'var(--color-surface-elevated-light)',
              border: `1px solid var(--color-border-light)`,
              color: 'var(--color-text-primary-light)'
            }}
          >
            <pre className="whitespace-pre-wrap break-words font-mono">{event.fullPromptText}</pre>
          </div>
        </div>
      )}

      {/* Full Response Text */}
      {event.fullResponseText && (
        <div>
          <h4 
            className="text-sm font-medium mb-2" 
            style={{ color: 'var(--color-text-secondary-light)' }}
          >
            Assistant Response
          </h4>
          <div 
            className="p-4 rounded-lg text-sm max-h-64 overflow-y-auto" 
            style={{
              backgroundColor: 'var(--color-surface-elevated-light)',
              border: `1px solid var(--color-border-light)`,
              color: 'var(--color-text-primary-light)'
            }}
          >
            <pre className="whitespace-pre-wrap break-words font-mono">{event.fullResponseText}</pre>
          </div>
        </div>
      )}

      {/* Statistics */}
      {event.stats && (
        <div className="space-y-4">
          <h3 
            className="text-lg font-semibold" 
            style={{ color: 'var(--color-text-primary-light)' }}
          >
            Statistics
          </h3>
          
          {/* Basic Stats */}
          <div 
            className="p-4 rounded-md" 
            style={{
              backgroundColor: 'var(--color-surface-light)',
              border: `1px solid var(--color-border-light)`
            }}
          >
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-secondary-light)' }}>Prompts:</span>
                  <span style={{ color: 'var(--color-text-primary-light)' }}>{event.stats.promptCount}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-secondary-light)' }}>Tool Invocations:</span>
                  <span style={{ color: 'var(--color-text-primary-light)' }}>{event.stats.toolInvocations}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-secondary-light)' }}>Files Created:</span>
                  <span style={{ color: 'var(--color-text-primary-light)' }}>{event.stats.filesCreated}</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-secondary-light)' }}>Files Modified:</span>
                  <span style={{ color: 'var(--color-text-primary-light)' }}>{event.stats.filesModified}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-secondary-light)' }}>Lines Added:</span>
                  <span style={{ color: colors.success }}>+{event.stats.linesAdded}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: 'var(--color-text-secondary-light)' }}>Lines Deleted:</span>
                  <span style={{ color: colors.error }}>-{event.stats.linesDeleted}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Analytics */}
          <div 
            className="space-y-4 pt-4" 
            style={{ borderTop: `1px solid var(--color-border-light)` }}
          >
            <h4 
              className="text-lg font-medium" 
              style={{ color: 'var(--color-text-primary-light)' }}
            >
              Enhanced Analytics
            </h4>
            
            {renderToolCategories()}
            {renderToolTypes()}
            {renderToolPatterns()}
            {renderWorkflowPatterns()}
          </div>
        </div>
      )}
    </div>
  );
};

export default SpecDetailsView;