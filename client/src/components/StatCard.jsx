import React from 'react';
import { Card, CardContent } from './ui/card';

export const StatCard = ({ title, value, icon: Icon, description, trend, className }) => {
  return (
    <Card className={`relative overflow-hidden group border border-border/50 bg-card ${className}`}>
      {/* Decorative colored glow on hover */}
      <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-secondary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0">
          <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
          <div className="p-2.5 rounded-lg bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300">
            {Icon && <Icon className="h-5 w-5" />}
          </div>
        </div>
        
        <div className="flex items-baseline justify-between mt-4">
          <div>
            <h2 className="text-3xl font-bold tracking-tight font-display text-foreground">{value}</h2>
            {description && (
              <p className="text-xs text-muted-foreground mt-1.5">{description}</p>
            )}
          </div>
          
          {trend && (
            <span
              className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                trend.type === 'positive'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-400'
                  : 'bg-rose-100 text-rose-800 dark:bg-rose-950/30 dark:text-rose-400'
              }`}
            >
              {trend.text}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatCard;
