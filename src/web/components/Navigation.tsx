import React from 'react';
import ThemeToggle from './ThemeToggle';

interface NavigationProps {
    projectName: string;
}

const Navigation: React.FC<NavigationProps> = ({projectName}) => {
    return (
        <nav className="px-6 h-16 border-b border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur transition-colors duration-200">
            <div className="h-full flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                    <h1 className="truncate text-lg font-semibold text-neutral-900 dark:text-neutral-100">{projectName || 'Loading...'}</h1>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">powered by</span>
                    <a
                        href="https://backlog.md"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-stone-600 hover:text-stone-700 dark:text-stone-400 dark:hover:text-stone-300 hover:underline whitespace-nowrap transition-colors duration-200"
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
