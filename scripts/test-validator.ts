
import { executeJavaScript } from '../lib/validation/execute-javascript';

const main = async () => {
  const result = await executeJavaScript(`
    let count = 0;

    function createCounter() {
      return () => ++count;
    }

    const a = createCounter();
    const b = createCounter();

    console.log(a());
    console.log(b());
  `);

  console.log('Actual output:');
  console.log(result);

  console.log(
    'Verification:',
    result === '1\n2' ? 'PASSED' : 'FAILED'
  );
};

main().catch(console.error);
