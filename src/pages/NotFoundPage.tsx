import React from 'react';
import { Link } from 'react-router-dom';
import Shell, { usePage } from 'components/Shell';

const NotFoundPage: React.FC = () => {
  usePage('Page not found, NZ Bird Sound Database');
  return (
    <Shell>
      <div className="wrap plain">
        <h1>This page has flown off</h1>
        <p>Try <Link to="/">the bird list</Link> or <Link to="/match">match a sound</Link>.</p>
      </div>
    </Shell>
  );
};
export default NotFoundPage;
