import React from 'react';
import { SpecTimelineEvent } from '../../data/types/TimelineEvent';
import { Logger } from '../../utils/logging/Logger';
import { colors, themed } from '../../config/colors';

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
          style={{ color: themed.textMuted }}
        >
          Tool Categories
        </h4>
        <div className="space-y-1">
          {categories.search > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: themed.link }}>Search Tools:</span>
              <span style={{ color: themed.textStrong }}>{categories.search}</span>
            </div>
          )}
          {categories.read > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: colors.success }}>Read Tools:</span>
              <span style={{ color: themed.textStrong }}>{categories.read}</span>
            </div>
          )}
          {categories.write > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: colors.warning }}>Write Tools:</span>
              <span style={{ color: themed.textStrong }}>{categories.write}</span>
            </div>
          )}
          {categories.action > 0 && (
            <div className="flex justify-between text-sm">
              <span style={{ color: colors.primary[400] }}>Action Tools:</span>
              <span style={{ color: themed.textStrong }}>{categories.action}</span>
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
          style={{ color: themed.textMuted }}
        >
          Specific Tools Used
        </h4>
        <div className="space-y-1 max-h-32 overflow-y-auto">
          {Object.entries(event.stats.toolTypes)
            .sort(([,a], [,b]) => b - a)
            .map(([tool, count]) => (
              <div key={tool} className="flex justify-between text-sm">
                <span style={{ color: themed.textMuted }}>{tool}:</span>
                <span style={{ color: themed.textStrong }}>{count}</span>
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
          style={{ color: themed.textMuted }}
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
          style={{ color: themed.textMuted }}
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
          backgroundColor: themed.inset,
          borderColor: themed.border
        }}
      >
        <h3 
          className="text-lg font-semibold mb-6" 
          style={{ color: themed.textStrong }}
        >
          Basic Information
        </h3>
        <div 
          className="p-4 rounded-md" 
          style={{
            backgroundColor: themed.well,
            border: `1px solid ${themed.border}`
          }}
        >
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span style={{ color: themed.textMuted }}>Timestamp:</span>
              <span style={{ color: themed.textStrong }}>
                {formatTimestamp(event.timestamp)}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ color: themed.textMuted }}>Spec ID:</span>
              <span 
                className="font-mono text-xs break-all ml-2" 
                style={{ color: themed.link }}
              >
                {event.specId}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ color: themed.textMuted }}>Version:</span>
              <span style={{ color: themed.textStrong }}>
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
          backgroundColor: themed.inset,
          borderColor: themed.border
        }}
      >
        <h3 
          className="text-lg font-semibold mb-6" 
          style={{ color: themed.textStrong }}
        >
          Content
        </h3>
        <div className="space-y-4">
          <div>
            <h4 
              className="text-sm font-medium mb-2" 
              style={{ color: themed.textMuted }}
            >
              Title
            </h4>
            <div 
              className="p-4 rounded-md text-sm leading-relaxed" 
              style={{
                backgroundColor: themed.well,
                border: `1px solid ${themed.border}`,
                color: themed.textStrong
              }}
            >
              {event.title}
            </div>
          </div>
          
          {event.description && (
            <div>
              <h4 
                className="text-sm font-medium mb-2" 
                style={{ color: themed.textMuted }}
              >
                Description
              </h4>
              <div 
                className="p-4 rounded-md text-sm leading-relaxed" 
                style={{
                  backgroundColor: themed.well,
                  border: `1px solid ${themed.border}`,
                  color: themed.textStrong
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
            style={{ color: themed.textMuted }}
          >
            Full Prompt
          </h4>
          <div 
            className="p-4 rounded-lg text-sm max-h-64 overflow-y-auto" 
            style={{
              backgroundColor: themed.inset,
              border: `1px solid ${themed.border}`,
              color: themed.textStrong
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
            style={{ color: themed.textMuted }}
          >
            Assistant Response
          </h4>
          <div 
            className="p-4 rounded-lg text-sm max-h-64 overflow-y-auto" 
            style={{
              backgroundColor: themed.inset,
              border: `1px solid ${themed.border}`,
              color: themed.textStrong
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
            style={{ color: themed.textStrong }}
          >
            Statistics
          </h3>
          
          {/* Basic Stats */}
          <div 
            className="p-4 rounded-md" 
            style={{
              backgroundColor: themed.well,
              border: `1px solid ${themed.border}`
            }}
          >
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: themed.textMuted }}>Prompts:</span>
                  <span style={{ color: themed.textStrong }}>{event.stats.promptCount}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: themed.textMuted }}>Tool Invocations:</span>
                  <span style={{ color: themed.textStrong }}>{event.stats.toolInvocations}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: themed.textMuted }}>Files Created:</span>
                  <span style={{ color: themed.textStrong }}>{event.stats.filesCreated}</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: themed.textMuted }}>Files Modified:</span>
                  <span style={{ color: themed.textStrong }}>{event.stats.filesModified}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: themed.textMuted }}>Lines Added:</span>
                  <span style={{ color: colors.success }}>+{event.stats.linesAdded}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: themed.textMuted }}>Lines Deleted:</span>
                  <span style={{ color: colors.error }}>-{event.stats.linesDeleted}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Enhanced Analytics */}
          <div 
            className="space-y-4 pt-4" 
            style={{ borderTop: `1px solid ${themed.border}` }}
          >
            <h4 
              className="text-lg font-medium" 
              style={{ color: themed.textStrong }}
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