import React from 'react';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background p-6">
          <div className="max-w-md w-full border border-destructive/20 bg-destructive/5 rounded-lg p-6 space-y-4 shadow-lg text-center">
            <div className="inline-flex p-3 bg-destructive/10 text-destructive rounded-full">
              <ShieldAlert className="h-8 w-8" />
            </div>
            
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold font-display text-foreground">Something went wrong</h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                An unexpected rendering error occurred inside the application. Please reload the page or contact IT support if the issue persists.
              </p>
            </div>

            {this.state.error && (
              <pre className="text-[10px] bg-background border p-3 rounded text-left overflow-x-auto text-destructive font-mono max-h-[120px]">
                {this.state.error.toString()}
              </pre>
            )}

            <Button onClick={this.handleReload} className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90">
              <RefreshCw className="h-4 w-4 mr-1.5" /> Reload Application
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
