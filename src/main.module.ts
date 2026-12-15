// Entry point: start the app, or explain on screen why it could not start.
import { startApp } from './app.module';
import { showFatalError } from './ui/fatal-error.component';

try {
  startApp();
} catch (error) {
  showFatalError(error);
}
