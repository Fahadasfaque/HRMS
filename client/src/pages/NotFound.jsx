import React from 'react';
import { Link } from 'react-router-dom';
import { HelpCircle, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/button';

export const NotFound = () => {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-5">
        <div className="inline-flex p-4 bg-primary/10 text-primary rounded-full animate-bounce">
          <HelpCircle className="h-10 w-10" />
        </div>

        <div className="space-y-2">
          <h1 className="text-7xl font-black font-mono tracking-wider text-primary">404</h1>
          <h2 className="text-xl font-bold font-display text-foreground">Resource Not Found</h2>
          <p className="text-xs text-muted-foreground leading-relaxed">
            The page or record you are trying to view does not exist, has been deleted, or you have insufficient permissions to access it.
          </p>
        </div>

        <div className="pt-2">
          <Link to="/dashboard">
            <Button className="bg-primary hover:bg-primary/95 text-white font-display">
              <ArrowLeft className="h-4 w-4 mr-1.5" /> Return to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
