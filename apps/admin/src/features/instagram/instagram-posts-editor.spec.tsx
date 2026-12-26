import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type * as ZaUi from '@za/ui';
import { ApiError } from '@/lib/api/client';
import {
  useAddInstagramPostMutation,
  useFrameInstagramPostMutation,
  useRemoveInstagramPostMutation,
  type InstagramPost,
} from './api';
import { InstagramPostsEditor } from './instagram-posts-editor';

const showToastMock = jest.fn();

jest.mock('@za/ui', () => {
  const actual = jest.requireActual<typeof ZaUi>('@za/ui');
  return { ...actual, useToast: () => ({ showToast: showToastMock }) };
});

jest.mock('./api', () => ({
  instagramImageUrl: (post: { imagePath: string }) =>
    `https://api.test/v1${post.imagePath}`,
  useAddInstagramPostMutation: jest.fn(),
  useFrameInstagramPostMutation: jest.fn(),
  useRemoveInstagramPostMutation: jest.fn(),
}));

const LINK = 'https://www.instagram.com/p/ABC/';

function post(id: string, isVideo = false): InstagramPost {
  return {
    id,
    permalink: `https://www.instagram.com/p/${id}/`,
    isVideo,
    addedAt: '2026-12-26T10:00:00.000Z',
    imagePath: `/storefront/instagram/media/${id}`,
    framing: null,
  };
}

function file(type: string, size = 10): File {
  const picture = new File(['x'], 'photo', { type });
  Object.defineProperty(picture, 'size', { value: size });
  return picture;
}

function choose(picture: File) {
  fireEvent.change(screen.getByTestId('instagram-picture-input'), {
    target: { files: [picture] },
  });
}

/** Every picture is a phone screenshot, 1000 × 2000, or fails to load. */
function mockPictures(loads = true) {
  class LoadedImage {
    naturalWidth = 1000;
    naturalHeight = 2000;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(_url: string) {
      queueMicrotask(() =>
        act(() => (loads ? this.onload?.() : this.onerror?.())),
      );
    }
  }
  global.Image = LoadedImage as unknown as typeof Image;
}

/** The box that places the picture shown with this alt text. */
function boxOf(picture: HTMLElement) {
  return (picture.parentElement as HTMLElement).style;
}

describe('InstagramPostsEditor', () => {
  const add = jest.fn();
  const frame = jest.fn();
  const remove = jest.fn();
  const RealImage = global.Image;

  afterEach(() => {
    global.Image = RealImage;
  });

  beforeEach(() => {
    showToastMock.mockClear();
    add.mockReset();
    frame.mockReset();
    remove.mockReset();
    mockPictures();
    (useFrameInstagramPostMutation as jest.Mock).mockReturnValue({
      mutateAsync: frame,
      isPending: false,
    });
    (useAddInstagramPostMutation as jest.Mock).mockReturnValue({
      mutateAsync: add,
      isPending: false,
    });
    (useRemoveInstagramPostMutation as jest.Mock).mockReturnValue({
      mutateAsync: remove,
      isPending: false,
    });
    URL.createObjectURL = jest.fn(() => 'blob:preview');
    URL.revokeObjectURL = jest.fn();
  });

  it('needs both a picture and a link', async () => {
    render(<InstagramPostsEditor posts={[]} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );

    expect(screen.getByText('Choose the post’s picture.')).toBeInTheDocument();
    expect(screen.getByText('Paste the link to the post.')).toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();
  });

  it('adds a post, then clears the form', async () => {
    add.mockResolvedValue({ posts: [] });
    render(<InstagramPostsEditor posts={[]} />);
    const picture = file('image/jpeg');

    choose(picture);
    await userEvent.type(
      screen.getByLabelText('Link to the post'),
      ` ${LINK} `,
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );

    expect(add).toHaveBeenCalledWith({ link: LINK, picture, framing: null });
    expect(screen.getByLabelText('Link to the post')).toHaveValue('');
    expect(
      screen.getByRole('button', { name: 'Choose a picture' }),
    ).toBeInTheDocument();
    expect(showToastMock).toHaveBeenCalledWith({
      tone: 'success',
      title: 'Added to the homepage',
    });
  });

  it('says why a picture can’t be used', () => {
    render(<InstagramPostsEditor posts={[]} />);

    choose(file('image/heic'));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'This kind of file can’t be used.',
    );
    choose(file('image/png', 10 * 1024 * 1024 + 1));
    expect(screen.getByRole('alert')).toHaveTextContent('over 10 MB');
    choose(file('image/png'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps what was entered when the API turns the link away', async () => {
    add.mockRejectedValue(
      new ApiError('INSTAGRAM_LINK_INVALID', 'Not a post link.', 400),
    );
    render(<InstagramPostsEditor posts={[]} />);

    choose(file('image/jpeg'));
    await userEvent.type(screen.getByLabelText('Link to the post'), 'nope');
    await userEvent.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );

    expect(await screen.findByText('Not a post link.')).toBeInTheDocument();
    expect(screen.getByLabelText('Link to the post')).toHaveValue('nope');
    expect(
      screen.getByRole('button', { name: 'Change the picture' }),
    ).toBeInTheDocument();
  });

  it('adds a post with its picture moved and zoomed first', async () => {
    add.mockResolvedValue({ posts: [] });
    const user = userEvent.setup();
    render(<InstagramPostsEditor posts={[]} />);
    expect(
      screen.queryByRole('button', { name: 'Zoom & move' }),
    ).not.toBeInTheDocument();

    choose(file('image/png'));
    await user.click(screen.getByRole('button', { name: 'Zoom & move' }));
    // It opens as the homepage would show it: filling the square.
    expect(await screen.findByTestId('framing-zoom')).toHaveTextContent('100%');
    screen.getByTestId('framing-stage').focus();
    await user.keyboard('{Shift>}{ArrowDown}{/Shift}+');
    expect(screen.getByTestId('framing-zoom')).toHaveTextContent('105%');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(add).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Link to the post'), LINK);
    await user.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({
        framing: { zoom: 1.05, offsetX: 0, offsetY: 5.3 },
      }),
    );
  });

  it('forgets how a picture was moved when another is chosen, or on Cancel', async () => {
    add.mockResolvedValue({ posts: [] });
    const user = userEvent.setup();
    render(<InstagramPostsEditor posts={[]} />);

    choose(file('image/png'));
    await user.click(screen.getByRole('button', { name: 'Zoom & move' }));
    await user.click(await screen.findByRole('button', { name: 'Zoom in' }));
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    choose(file('image/jpeg'));
    await user.click(screen.getByRole('button', { name: 'Zoom & move' }));
    expect(await screen.findByTestId('framing-zoom')).toHaveTextContent('100%');
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    await user.type(screen.getByLabelText('Link to the post'), LINK);
    await user.click(
      screen.getByRole('button', { name: 'Add to the homepage' }),
    );
    expect(add).toHaveBeenCalledWith(
      expect.objectContaining({ framing: null }),
    );
  });

  it('moves and zooms the picture of a post on the homepage', async () => {
    frame.mockResolvedValue({ posts: [] });
    const user = userEvent.setup();
    const framed = {
      ...post('b'),
      framing: { zoom: 2, offsetX: 10, offsetY: -30 },
    };
    render(<InstagramPostsEditor posts={[post('a'), framed]} />);
    // The page shows each picture as the homepage does.
    expect(boxOf(screen.getByAltText('Instagram post 1')).width).toBe('100%');
    expect(boxOf(screen.getByAltText('Instagram post 2')).width).toBe('200%');

    await user.click(
      screen.getByRole('button', {
        name: 'Zoom and move the picture of post 2',
      }),
    );
    expect(await screen.findByTestId('framing-zoom')).toHaveTextContent('200%');
    await user.click(screen.getByRole('button', { name: 'Whole photo' }));
    expect(screen.getByTestId('framing-zoom')).toHaveTextContent('50%');
    await user.click(screen.getByRole('button', { name: 'Fill the square' }));
    await user.click(screen.getByRole('button', { name: 'Zoom in' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(frame).toHaveBeenCalledWith({
      id: 'b',
      framing: { zoom: 1.1, offsetX: 0, offsetY: 0 },
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(showToastMock).toHaveBeenCalledWith({
      tone: 'success',
      title: 'Picture updated on the homepage',
    });
  });

  it('keeps the picture open as it was set when it can’t be saved', async () => {
    frame.mockRejectedValue(new ApiError('NETWORK_ERROR', 'Offline.', 503));
    const user = userEvent.setup();
    render(<InstagramPostsEditor posts={[post('a')]} />);

    await user.click(
      screen.getByRole('button', {
        name: 'Zoom and move the picture of post 1',
      }),
    );
    await user.click(await screen.findByRole('button', { name: 'Zoom in' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(showToastMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tone: 'danger',
        title: 'Couldn’t save the picture',
      }),
    );
    expect(screen.getByTestId('framing-zoom')).toHaveTextContent('110%');
  });

  it('says so when a picture can’t be loaded to be moved', async () => {
    mockPictures(false);
    render(<InstagramPostsEditor posts={[post('a')]} />);

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Zoom and move the picture of post 1',
      }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Couldn’t load the picture.',
    );
    expect(
      screen.queryByRole('button', { name: 'Save' }),
    ).not.toBeInTheDocument();
  });

  it('shows the homepage’s posts and removes one once confirmed', async () => {
    remove.mockResolvedValue({ posts: [] });
    render(<InstagramPostsEditor posts={[post('a'), post('b', true)]} />);

    expect(
      screen.getByText('On the homepage now (2 of 4)'),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText('Instagram post 1').closest('a'),
    ).toHaveAttribute('href', 'https://www.instagram.com/p/a/');
    expect(screen.getAllByText('Video')).toHaveLength(1);

    await userEvent.click(
      screen.getByRole('button', { name: 'Remove post 2' }),
    );
    expect(remove).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Remove',
      }),
    );

    expect(remove).toHaveBeenCalledWith('b');
  });
});
