import React, { useEffect, useState, useCallback } from 'react';
import { Modal, Form, Alert } from 'react-bootstrap';
import type { Preferences } from '../services/storage';
import { useAppSelector, useAppDispatch } from '../store';
import { updatePreferences } from '../store/slices/preferencesSlice';
import { updateRepositoryPreferences } from '../store/intents/preferencesIntents';
import { timezonesByRegion, DEFAULT_TIMEZONE } from '../config/timezones';

interface PreferencesModalProps {
  show: boolean;
  onClose: () => void;
  onRepoUrlChange?: (url: string) => void;
}

const PreferencesModal: React.FC<PreferencesModalProps> = ({ show, onClose, onRepoUrlChange }) => {
  const dispatch = useAppDispatch();
  const preferences = useAppSelector(state => state.preferences);
  const [prefs, setPrefs] = useState<Preferences>({});
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<{ [k: string]: string }>({});
  const [repoUrl, setRepoUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  // `?source=dolt`: the timeline shows the coding KB's own Dolt history. Its
  // location is known, so there is no repository to choose or validate.
  const doltMode = new URLSearchParams(window.location.search).get('source') === 'dolt';

  useEffect(() => {
    if (show) {
      setPrefs(preferences);
      const saved = preferences.repoUrl || '';
      setRepoUrl(saved.startsWith('dolt://') ? '' : saved);
      setUsername(preferences.username || '');
      setPassword(''); // Don't populate password for security
      setSuccess(false);
      setErrors({});
    }
  }, [show, preferences]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setPrefs(prev => ({ ...prev, [name]: value }));
  };

  const validate = useCallback(() => {
    const errs: { [k: string]: string } = {};
    if (doltMode) return errs;
    if (repoUrl && !repoUrl.match(/^(https?:\/\/|git@|ssh:\/\/).+\.git$/)) {
      errs.repoUrl = 'Repository URL should end with .git and start with http://, https://, git@, or ssh://';
    }
    return errs;
  }, [repoUrl, doltMode]);

  const handleSave = useCallback(() => {
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    // Update other preferences (excluding repoUrl and username)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { repoUrl: _repoUrl, username: _username, ...otherPrefs } = prefs;
    dispatch(updatePreferences(otherPrefs));

    if (doltMode) {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 1500);
      onClose();
      return;
    }

    // Update repository preferences (which will also add to recent repositories)
    dispatch(updateRepositoryPreferences({
      repoUrl,
      username: username || undefined
    }));

    // Store credentials if provided for HTTPS URLs
    if (repoUrl.startsWith('http')) {
      if (username && password) {
        const credentials = btoa(`${username}:${password}`);
        localStorage.setItem('git-credentials', credentials);
      } else {
        // Clear credentials if not provided
        localStorage.removeItem('git-credentials');
      }
    }

    // Notify parent component about repo URL change
    // Always trigger a refresh when saving, even if the URL hasn't changed
    if (onRepoUrlChange && repoUrl) {
      onRepoUrlChange(repoUrl);
    }

    setSuccess(true);
    setTimeout(() => setSuccess(false), 1500);
    onClose();
  }, [dispatch, repoUrl, username, password, prefs, onRepoUrlChange, onClose, validate, doltMode]);

  // Handle keyboard shortcuts
  useEffect(() => {
    if (!show) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        // Don't trigger save if user is in a textarea and pressing Enter
        const target = e.target as HTMLElement;
        if (target.tagName !== 'TEXTAREA') {
          e.preventDefault();
          handleSave();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [show, onClose, handleSave]);

  return (
    <Modal
      show={show}
      onHide={onClose}
      centered
      style={{
        '--bs-modal-border-radius': '8px'
      } as React.CSSProperties}
    >
      <Modal.Header
        closeButton
        style={{
          backgroundColor: 'var(--color-surface-light)',
          borderBottom: '1px solid var(--color-border-light)',
          borderTopLeftRadius: '8px',
          borderTopRightRadius: '8px'
        }}
      >
        <Modal.Title style={{
          color: 'var(--color-primary-700)',
          fontWeight: '600',
          fontSize: '1.25rem'
        }}>
          Settings
        </Modal.Title>
      </Modal.Header>
      <Modal.Body style={{
        backgroundColor: 'var(--color-surface-light)',
        color: 'var(--color-text-primary-light)'
      }}>
        <Form>
          {doltMode ? (
            <Form.Group className="mb-3" data-testid="source-dolt">
              <Form.Label>Source</Form.Label>
              <div style={{ fontFamily: 'monospace' }}>dolt://knowledge</div>
              <Form.Text className="text-muted d-block">
                The coding knowledge base: every observation, digest and insight in its
                Dolt history, served by coding. Nothing to configure. Open the timeline
                without <code>?source=dolt</code> to look at a Git repository instead.
              </Form.Text>
            </Form.Group>
          ) : (
            <>
            <Form.Group className="mb-3">
              <Form.Label>Git Repository URL</Form.Label>
              <Form.Control
                type="text"
                placeholder="https://github.com/username/repo.git or git@github.com:username/repo.git"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSave();
                  }
                }}
                isInvalid={!!errors.repoUrl}
              />
              <Form.Control.Feedback type="invalid">{errors.repoUrl}</Form.Control.Feedback>
            
              {preferences.recentRepositories && preferences.recentRepositories.length > 0 && (
                <div className="mt-2">
                  <Form.Text className="text-muted d-block mb-1">
                    Or select from recent repositories:
                  </Form.Text>
                  <Form.Select
                    size="sm"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setRepoUrl(e.target.value);
                      }
                    }}
                    style={{
                      backgroundColor: 'var(--color-surface-elevated-light)',
                      border: '1px solid var(--color-border-light)',
                      color: 'var(--color-text-primary-light)'
                    }}
                  >
                    <option value="">Select a recent repository...</option>
                    {preferences.recentRepositories.map((url, index) => (
                      <option key={index} value={url}>
                        {url.replace(/^https?:\/\//, '').replace(/\.git$/, '')}
                      </option>
                    ))}
                  </Form.Select>
                </div>
              )}
            
              <Form.Text className="text-muted mt-2 d-block">
                Enter the URL of the Git repository you want to visualize.
                Both HTTPS and SSH formats are supported.
              </Form.Text>
            </Form.Group>

            {repoUrl && repoUrl.startsWith('http') && (
              <>
                <Form.Group className="mb-3">
                  <Form.Label>Username (for private HTTPS repositories)</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Git username (optional for public repos)"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>Password/Token (for private HTTPS repositories)</Form.Label>
                  <Form.Control
                    type="password"
                    placeholder="Personal access token (optional for public repos)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                  />
                  <Form.Text muted>
                    Leave empty for public repositories. For private repos, use a personal access token
                    instead of your password (GitHub requires this). Credentials are stored locally in your browser.
                  </Form.Text>
                </Form.Group>
              </>
            )}
            </>
          )}

          <Form.Group className="mb-3">
            <Form.Label>Timezone</Form.Label>
            <Form.Select
              name="timezone"
              value={prefs.timezone || DEFAULT_TIMEZONE}
              onChange={handleChange}
            >
              {Object.entries(timezonesByRegion).map(([region, timezones]) => (
                <optgroup key={region} label={region}>
                  {timezones.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Form.Select>
            <Form.Text className="text-muted">
              Used for displaying public holidays and bridge days in the timeline
            </Form.Text>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Animation Speed</Form.Label>
            <div className="d-flex align-items-center">
              <Form.Range
                name="animationSpeed"
                min="0.1"
                max="5"
                step="0.1"
                value={prefs.animationSpeed || 1}
                onChange={handleChange}
                className="flex-grow-1 me-2"
              />
              <span className="text-muted">{prefs.animationSpeed || 1}x</span>
            </div>
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Check
              type="checkbox"
              id="autoDrift"
              name="autoDrift"
              label="Auto-drift (automatically scroll through timeline)"
              checked={!!prefs.autoDrift}
              onChange={(e) => setPrefs(prev => ({ ...prev, autoDrift: e.target.checked }))}
            />
          </Form.Group>

          <Form.Group className="mb-3">
            <Form.Label>Calendar Display Options</Form.Label>
            <Form.Check
              type="checkbox"
              id="showHolidays"
              name="showHolidays"
              label="Show public holidays"
              checked={prefs.showHolidays ?? true}
              onChange={(e) => setPrefs(prev => ({ ...prev, showHolidays: e.target.checked }))}
            />
            <Form.Check
              type="checkbox"
              id="showBridgeDays"
              name="showBridgeDays"
              label="Show bridge days (days between holidays and weekends)"
              checked={prefs.showBridgeDays ?? true}
              onChange={(e) => setPrefs(prev => ({ ...prev, showBridgeDays: e.target.checked }))}
            />
          </Form.Group>
        </Form>

        {success && <Alert variant="success" className="mt-3">Settings saved!</Alert>}
      </Modal.Body>
      <Modal.Footer style={{ backgroundColor: 'var(--color-surface-elevated-light)', borderTop: '1px solid var(--color-border-light)' }}>
        <button
          className="btn"
          style={{
            backgroundColor: 'transparent',
            border: '1px solid var(--color-primary-400)',
            color: 'var(--color-primary-700)',
            borderRadius: '6px',
            padding: '0.5rem 1rem',
            marginRight: '0.5rem',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-primary-100)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
          onClick={onClose}
        >
          Cancel
        </button>
        <button
          className="btn"
          style={{
            backgroundColor: 'var(--color-accent-600)',
            border: '1px solid var(--color-accent-600)',
            color: 'white',
            borderRadius: '6px',
            padding: '0.5rem 1rem',
            transition: 'all 0.2s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-accent-700)';
            e.currentTarget.style.borderColor = 'var(--color-accent-700)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'var(--color-accent-600)';
            e.currentTarget.style.borderColor = 'var(--color-accent-600)';
          }}
          onClick={handleSave}
        >
          Save
        </button>
      </Modal.Footer>
    </Modal>
  );
};

export default PreferencesModal;