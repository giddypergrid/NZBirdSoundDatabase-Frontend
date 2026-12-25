import React from 'react';

// The board standing in the grass beside the birds. Change the lines here when there is news.
const UPDATES = [
  'We gladly reconstructed the website.',
  'We added more birds.',
  'We seriously reconstructed the database, so what you see now will be much different.',
  'We upgraded the description match and plan to cancel “Match a sound”.',
];

const NoticeBoard: React.FC = () => (
  <aside className="board" aria-label="Updates">
    <div className="board-face">
      <h2>Updates</h2>
      <ul>{UPDATES.map(line => <li key={line}>{line}</li>)}</ul>
    </div>
  </aside>
);
export default NoticeBoard;
