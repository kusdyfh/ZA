import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhotoFramingDialog, type FramingPhoto } from './photo-framing-dialog';

const photos: FramingPhoto[] = [
  {
    key: 'front',
    url: 'https://cdn.example/front.jpg',
    altText: 'Front',
    framing: { zoom: 1, offsetX: 0, offsetY: 0 },
  },
  {
    key: 'back',
    url: 'https://cdn.example/back.jpg',
    altText: 'Back',
    framing: { zoom: 1.5, offsetX: 4, offsetY: -6 },
  },
];

function renderDialog(openKey: string | null = 'front') {
  const onApply = jest.fn();
  const onClose = jest.fn();
  const view = render(
    <PhotoFramingDialog
      photos={photos}
      openKey={openKey}
      onClose={onClose}
      onApply={onApply}
    />,
  );
  return { ...view, onApply, onClose };
}

const stage = () => screen.getByTestId('framing-stage');
const zoomText = () => screen.getByTestId('framing-zoom').textContent;
/** The transform of the edited photo's layer. */
const photoTransform = () =>
  (screen.getByRole('img', { name: 'Front' }).parentElement as HTMLElement)
    .style.transform;

describe('PhotoFramingDialog', () => {
  it('stays closed without a photo to open on', () => {
    renderDialog(null);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('zooms with the buttons and the slider, and shows the result', async () => {
    const user = userEvent.setup();
    renderDialog();
    expect(zoomText()).toBe('100%');

    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    expect(zoomText()).toBe('110%');
    expect(photoTransform()).toBe('translate(0%, 0%) scale(1.1)');

    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    await user.click(screen.getByRole('button', { name: 'Zoom out' }));
    expect(zoomText()).toBe('90%');

    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), {
      target: { value: '250' },
    });
    expect(zoomText()).toBe('250%');
  });

  it('moves the photo with the arrow keys, further with Shift, and centres it again', async () => {
    const user = userEvent.setup();
    renderDialog();
    stage().focus();

    await user.keyboard('{ArrowRight}{ArrowRight}{Shift>}{ArrowUp}{/Shift}');
    expect(photoTransform()).toBe('translate(2%, -5%) scale(1)');

    await user.click(screen.getByRole('button', { name: 'Centre' }));
    expect(photoTransform()).toBe('');
  });

  it('zooms with the + and − keys, and goes back to the whole photo', async () => {
    const user = userEvent.setup();
    renderDialog();
    stage().focus();

    await user.keyboard('++');
    expect(zoomText()).toBe('110%');
    await user.keyboard('-');
    expect(zoomText()).toBe('105%');

    await user.click(screen.getByRole('button', { name: 'Whole photo' }));
    expect(zoomText()).toBe('100%');
    expect(screen.getByRole('button', { name: 'Whole photo' })).toBeDisabled();
  });

  it('steps through the photos, each with its own framing', async () => {
    const user = userEvent.setup();
    renderDialog();
    expect(screen.getByText('Photo 1 of 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next photo' }));
    expect(screen.getByText('Photo 2 of 2')).toBeInTheDocument();
    expect(zoomText()).toBe('150%');

    await user.click(screen.getByRole('button', { name: 'Photo 1 of 2' }));
    expect(zoomText()).toBe('100%');
  });

  it('lays another photo faintly over this one to match them', async () => {
    const user = userEvent.setup();
    renderDialog();
    const overlays = () => stage().querySelectorAll<HTMLElement>('.opacity-40');
    expect(overlays()).toHaveLength(0);

    await user.selectOptions(
      screen.getByLabelText('Show another photo over it, to match'),
      'back',
    );
    expect(overlays()).toHaveLength(1);
    expect(overlays()[0]?.style.transform).toBe(
      'translate(4%, -6%) scale(1.5)',
    );
  });

  it('applies every photo framing set, and cancels without applying', async () => {
    const user = userEvent.setup();
    const { onApply, onClose } = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApply).toHaveBeenCalledWith({
      front: { zoom: 1.1, offsetX: 0, offsetY: 0 },
      back: { zoom: 1.5, offsetX: 4, offsetY: -6 },
    });

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onClose).toHaveBeenCalled();
  });
});
