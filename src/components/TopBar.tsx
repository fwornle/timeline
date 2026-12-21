import React, { useState, useRef } from 'react';
import { Navbar, Container, OverlayTrigger, Tooltip, Overlay } from 'react-bootstrap';
import PreferencesModal from './PreferencesModal';
import { LoggingControl } from './ui/LoggingControl';
import ThemeSwitch from './ThemeSwitch';
import { useAppSelector } from '../store';
import { useLogger } from '../utils/logging/hooks/useLogger';
import { colors } from '../config/colors';

interface TopBarProps {
  onRepoUrlChange?: (url: string) => void;
  onReloadData?: () => void;
  onHardReload?: () => void;
  isLoading?: boolean;
}

const TopBar: React.FC<TopBarProps> = ({
  onRepoUrlChange,
  onReloadData,
  onHardReload,
  isLoading
}) => {
  const [showPrefs, setShowPrefs] = useState(false);
  const [showLoggingControl, setShowLoggingControl] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showSoftTooltip, setShowSoftTooltip] = useState(false);
  const [showHardTooltip, setShowHardTooltip] = useState(false);
  const softReloadRef = useRef<HTMLButtonElement>(null);
  const hardReloadRef = useRef<HTMLButtonElement>(null);
  
  const repoUrl = useAppSelector(state => state.preferences.repoUrl);
  const isReloadingSoft = useAppSelector(state => state.ui.isReloadingSoft);
  const isReloadingHard = useAppSelector(state => state.ui.isReloadingHard);
  const logger = useLogger({ component: 'TopBar', topic: 'ui' });

  const handleRepoUrlChange = (url: string) => {
    if (onRepoUrlChange) {
      onRepoUrlChange(url);
    }
  };

  const collapseClassName = `collapse navbar-collapse justify-content-between${expanded ? ' show' : ''}`;

  return (
    <>
      <Navbar
        expand="lg"
        className="w-100 px-0 mx-0 shadow-sm"
        style={{
          minHeight: '64px',
          backgroundColor: 'var(--tl-chrome-bg)',
          borderBottom: '1px solid var(--tl-chrome-border)'
        }}
      >
        <Container fluid>
          {/* Branding/Logo (left) - Clickable to go to About */}
          <Navbar.Brand href="#" className="d-flex align-items-center">
            <span
              className="d-none d-sm-inline fw-semibold"
              style={{
                color: 'var(--tl-chrome-text)',
                fontSize: '1.25rem',
                letterSpacing: '-0.025em'
              }}
            >
              Timeline
            </span>
          </Navbar.Brand>

          {/* Toggler for mobile */}
          <button
            className="navbar-toggler border-0"
            type="button"
            aria-controls="navbarNav"
            aria-expanded={expanded}
            aria-label="Toggle navigation"
            onClick={() => setExpanded((prev) => !prev)}
            style={{
              backgroundColor: 'transparent',
              boxShadow: 'none'
            }}
          >
            <span className="navbar-toggler-icon" />
          </button>

          <div className={collapseClassName} id="navbarNav">
            {/* Center area - Display repo URL */}
            <div className="navbar-nav mx-lg-auto text-center">
              {repoUrl && (
                <span
                  className="d-none d-md-inline"
                  style={{
                    color: 'var(--tl-chrome-muted)',
                    fontSize: '0.875rem',
                    fontFamily: 'monospace'
                  }}
                >
                  {repoUrl}
                </span>
              )}
            </div>

            {/* Quick Action Buttons (right) */}
            <div className="d-flex align-items-center gap-2 justify-content-end mt-2 mt-lg-0">
              {repoUrl && (
                <>
                  {/* Reload Data Button */}
                  <button
                    ref={softReloadRef}
                    className="btn btn-sm"
                    style={{
                      backgroundColor: isReloadingSoft ? colors.ui.reload.soft : 'transparent',
                      border: '1px solid var(--tl-btn-border)',
                      color: 'var(--tl-btn-text)',
                      borderRadius: '6px',
                      padding: '0.375rem 0.75rem',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!isReloadingSoft) {
                        e.currentTarget.style.backgroundColor = 'var(--tl-btn-hover-bg)';
                        e.currentTarget.style.borderColor = 'var(--tl-btn-hover-border)';
                      }
                      setShowSoftTooltip(true);
                    }}
                    onMouseLeave={(e) => {
                      if (!isReloadingSoft) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.borderColor = 'var(--tl-btn-border)';
                      }
                      setShowSoftTooltip(false);
                    }}
                    onClick={() => {
                      logger.info('Soft reload requested');
                      setShowSoftTooltip(false);
                      onReloadData?.();
                    }}
                    disabled={isLoading || isReloadingSoft || isReloadingHard}
                  >
                    <i className={`bi ${(isLoading || isReloadingSoft) ? 'bi-hourglass-split' : 'bi-arrow-clockwise'}`} />
                  </button>
                  <Overlay
                    target={softReloadRef.current}
                    show={showSoftTooltip && !isReloadingSoft && !isReloadingHard}
                    placement="bottom"
                  >
                    {(props) => (
                      <Tooltip {...props}>
                        Reload data from cache or upstream repository
                      </Tooltip>
                    )}
                  </Overlay>

                  {/* Hard Reload Button */}
                  <button
                    ref={hardReloadRef}
                    className="btn btn-sm"
                    style={{
                      backgroundColor: isReloadingHard ? colors.ui.reload.hard : 'transparent',
                      border: '1px solid var(--color-warning)',
                      color: isReloadingHard ? 'white' : 'var(--color-warning)',
                      borderRadius: '6px',
                      padding: '0.375rem 0.75rem',
                      transition: 'all 0.2s ease'
                    }}
                    onMouseEnter={(e) => {
                      if (!isReloadingHard) {
                        e.currentTarget.style.backgroundColor = 'var(--color-warning)';
                        e.currentTarget.style.color = 'white';
                      }
                      setShowHardTooltip(true);
                    }}
                    onMouseLeave={(e) => {
                      if (!isReloadingHard) {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.color = 'var(--color-warning)';
                      }
                      setShowHardTooltip(false);
                    }}
                    onClick={() => {
                      logger.info('Hard reload requested');
                      setShowHardTooltip(false);
                      onHardReload?.();
                    }}
                    disabled={isLoading || isReloadingSoft || isReloadingHard}
                  >
                    <i className={`bi ${(isLoading || isReloadingHard) ? 'bi-hourglass-split' : 'bi-exclamation-triangle'}`} />
                  </button>
                  <Overlay
                    target={hardReloadRef.current}
                    show={showHardTooltip && !isReloadingSoft && !isReloadingHard}
                    placement="bottom"
                  >
                    {(props) => (
                      <Tooltip {...props}>
                        <strong>Warning:</strong> This will delete the local repository clone and all cached data
                      </Tooltip>
                    )}
                  </Overlay>
                </>
              )}

              {/* Logging Control Button */}
              <OverlayTrigger
                placement="bottom"
                overlay={<Tooltip>Logging Configuration</Tooltip>}
              >
                <button
                  className="btn btn-sm"
                  style={{
                    backgroundColor: 'transparent',
                    border: '1px solid var(--tl-btn-border)',
                    color: 'var(--tl-btn-text)',
                    borderRadius: '6px',
                    padding: '0.375rem 0.75rem',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = 'var(--tl-btn-hover-bg)';
                    e.currentTarget.style.borderColor = 'var(--tl-btn-hover-border)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = 'transparent';
                    e.currentTarget.style.borderColor = 'var(--tl-btn-border)';
                  }}
                  title="Logging Configuration"
                  aria-label="Logging Configuration"
                  onClick={() => setShowLoggingControl(true)}
                  disabled={isLoading}
                >
                  <i className="bi bi-file-text" />
                </button>
              </OverlayTrigger>

              <ThemeSwitch />

              {/* Settings Button */}
              <button
                className="btn btn-sm"
                style={{
                  backgroundColor: 'transparent',
                  border: '1px solid var(--tl-btn-border)',
                  color: 'var(--tl-btn-text)',
                  borderRadius: '6px',
                  padding: '0.375rem 0.75rem',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'var(--tl-btn-hover-bg)';
                  e.currentTarget.style.borderColor = 'var(--tl-btn-hover-border)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.borderColor = 'var(--tl-btn-border)';
                }}
                title="Repository Settings"
                aria-label="Repository Settings"
                onClick={() => setShowPrefs(true)}
                disabled={isLoading}
              >
                <i className="bi bi-gear" />
              </button>
            </div>
          </div>
        </Container>
      </Navbar>

      <PreferencesModal
        show={showPrefs}
        onClose={() => setShowPrefs(false)}
        onRepoUrlChange={handleRepoUrlChange}
      />

      <LoggingControl
        isOpen={showLoggingControl}
        onClose={() => setShowLoggingControl(false)}
      />
    </>
  );
};

export default TopBar;