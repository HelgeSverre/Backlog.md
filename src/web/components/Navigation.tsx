import React from 'react';
import ThemeToggle from './ThemeToggle';

interface NavigationProps {
    projectName: string;
}

const Navigation: React.FC<NavigationProps> = ({projectName}) => {
    return (
        <nav className="px-6 h-16 border-b border-border bg-surface/95 backdrop-blur transition-colors duration-200">
            <div className="h-full flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                    <h1 className="truncate text-lg font-semibold text-foreground">{projectName || 'Loading...'}</h1>
                    <span className="text-xs text-foreground-subtle whitespace-nowrap">powered by</span>
                    <a
                        href="https://backlog.md"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-brand hover:text-brand-emphasis hover:underline whitespace-nowrap transition-colors duration-200"
                    >
                        Backlog.md
                    </a>
                </div>
                <ThemeToggle />
            </div>
        </nav>
    );
};

export default Navigation;
