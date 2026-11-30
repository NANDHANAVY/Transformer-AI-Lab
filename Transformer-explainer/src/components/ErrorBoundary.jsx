import { Component } from 'react';
import { withTranslation } from 'react-i18next';
import { TriangleAlert, RotateCcw } from 'lucide-react';

/** Catches rendering errors in a page so one broken visualization does not blank the whole app. */
class ErrorBoundaryInner extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  componentDidCatch(error, info) {
    console.error('Visualization error:', error, info);
  }

  render() {
    const { t } = this.props;
    if (!this.state.error) return this.props.children;
    return (
      <div className="card card-pad flex flex-col items-start gap-3" role="alert">
        <div className="flex items-center gap-2 text-bad">
          <TriangleAlert size={20} aria-hidden="true" />
          <h2 className="text-lg font-semibold">{t('errors.renderTitle')}</h2>
        </div>
        <p className="text-sm text-muted">{t('errors.renderBody')}</p>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            try {
              localStorage.removeItem('tal-state-v1');
            } catch {
              /* ignore */
            }
            window.location.reload();
          }}
        >
          <RotateCcw size={16} aria-hidden="true" />
          {t('errors.resetApp')}
        </button>
      </div>
    );
  }
}

export default withTranslation()(ErrorBoundaryInner);
